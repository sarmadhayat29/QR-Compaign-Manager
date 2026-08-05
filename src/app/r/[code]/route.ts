import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { appendUtmParams, validateDestinationUrl } from "@/lib/url";
import { isSupabaseConfigured } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import {
  detectDevice,
  getClientIp,
  getGeoFromHeaders,
  visitorHash,
} from "@/lib/request-meta";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;

  const ip = getClientIp(request) ?? "unknown";
  const ipLimit = rateLimit(`scan:ip:${ip}`, 120, 60_000);
  const codeLimit = rateLimit(`scan:code:${code}`, 300, 60_000);
  if (!ipLimit.allowed || !codeLimit.allowed) {
    return new NextResponse("Too many requests. Try again shortly.", {
      status: 429,
      headers: {
        "Retry-After": "60",
        "X-RateLimit-Remaining": "0",
      },
    });
  }

  if (!/^[a-z0-9]{4,32}$/i.test(code)) {
    return new NextResponse("Invalid code", { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json(
      {
        error:
          "Redirect service requires SUPABASE_SERVICE_ROLE_KEY in .env.local (free tier key).",
      },
      { status: 503 },
    );
  }

  const { data: campaign, error } = await admin
    .from("campaigns")
    .select("*")
    .eq("short_code", code)
    .maybeSingle();

  if (error || !campaign) {
    return new NextResponse("QR campaign not found", { status: 404 });
  }

  if (campaign.type !== "dynamic") {
    return new NextResponse("This code is static and has no redirect", {
      status: 400,
    });
  }

  if (campaign.status !== "live") {
    return new NextResponse(
      `This campaign is ${campaign.status}. Only live campaigns redirect.`,
      { status: 410 },
    );
  }

  if (!campaign.destination_url) {
    return new NextResponse("Campaign has no destination", { status: 422 });
  }

  let safeDestination: string;
  try {
    safeDestination = validateDestinationUrl(campaign.destination_url);
  } catch {
    return new NextResponse("Campaign destination is not allowed", {
      status: 422,
    });
  }

  const ua = request.headers.get("user-agent");
  const referrer = request.headers.get("referer");
  const device = detectDevice(ua ?? "");
  const geo = getGeoFromHeaders(request);
  const hash = visitorHash(ip === "unknown" ? null : ip, ua, campaign.id);

  const target = appendUtmParams(safeDestination, {
    utm_source: campaign.utm_source,
    utm_medium: campaign.utm_medium,
    utm_campaign: campaign.utm_campaign,
    utm_term: campaign.utm_term,
    utm_content: campaign.utm_content,
  });

  void (async () => {
    try {
      const { data: prior } = await admin
        .from("scans")
        .select("id")
        .eq("campaign_id", campaign.id)
        .eq("visitor_hash", hash)
        .limit(1)
        .maybeSingle();

      const isUnique = !prior;

      await admin.from("scans").insert({
        campaign_id: campaign.id,
        agency_id: campaign.agency_id,
        visitor_hash: hash,
        country: geo.country,
        city: geo.city,
        device_type: device.device_type,
        os: device.os,
        browser: device.browser,
        user_agent: ua?.slice(0, 512) ?? null,
        referrer: referrer?.slice(0, 512) ?? null,
        success: true,
      });

      await admin
        .from("campaigns")
        .update({
          total_scans: (campaign.total_scans ?? 0) + 1,
          unique_scanners: (campaign.unique_scanners ?? 0) + (isUnique ? 1 : 0),
          last_scanned_at: new Date().toISOString(),
        })
        .eq("id", campaign.id);
    } catch {
      // swallow
    }
  })();

  return NextResponse.redirect(target, 302);
}
