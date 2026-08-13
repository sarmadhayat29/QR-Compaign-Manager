import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { appendUtmParams, validateDestinationUrl } from "@/lib/url";
import { isSupabaseConfigured } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { SHORT_CODE_PATTERN } from "@/lib/qr";
import {
  detectDevice,
  getClientIp,
  getGeoFromHeaders,
  isAutomatedScanner,
  visitorHash,
} from "@/lib/request-meta";

function scanError(status: number, title: string, message: string) {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="font-family:system-ui,sans-serif;max-width:28rem;margin:12vh auto;padding:1.25rem;color:#171717;line-height:1.5">
    <h1 style="font-size:1.15rem;margin:0 0 .5rem">${escapeHtml(title)}</h1>
    <p style="margin:0;color:#525252">${escapeHtml(message)}</p>
  </body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeDestination(raw: string | null): string | null {
  if (!raw) return null;
  try {
    return validateDestinationUrl(raw);
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;

  const ip = getClientIp(request) ?? "unknown";
  const ipLimit = rateLimit(`scan:ip:${ip}`, 120, 60_000);
  const codeLimit = rateLimit(`scan:code:${code}`, 300, 60_000);
  if (!ipLimit.allowed || !codeLimit.allowed) {
    return scanError(429, "Too many requests", "Try again shortly.");
  }

  if (!SHORT_CODE_PATTERN.test(code)) {
    return scanError(400, "Invalid QR code", "This link is not a valid Vyru QR.");
  }

  if (!isSupabaseConfigured()) {
    return scanError(503, "Temporarily unavailable", "Please try again later.");
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return scanError(503, "Temporarily unavailable", "Please try again later.");
  }

  const ua = request.headers.get("user-agent");
  const referrer = request.headers.get("referer");
  const device = detectDevice(ua ?? "");
  const geo = getGeoFromHeaders(request);

  const { data: libraryQr, error: libraryError } = await admin
    .from("saved_qr_codes")
    .select("id, qr_kind, destination_url, is_active")
    .eq("short_code", code)
    .maybeSingle();

  // Missing columns (pre-migration) must not block campaign redirects.
  if (!libraryError && libraryQr) {
    if (libraryQr.qr_kind !== "dynamic") {
      return scanError(
        400,
        "Static QR code",
        "This code does not use a redirect.",
      );
    }
    if (!libraryQr.is_active) {
      return scanError(
        410,
        "QR code is paused",
        "The owner has turned this code off.",
      );
    }

    const target = safeDestination(libraryQr.destination_url);
    if (!target) {
      return scanError(
        422,
        "Destination unavailable",
        "This QR code does not have a valid destination right now.",
      );
    }

    const hash = visitorHash(
      ip === "unknown" ? null : ip,
      ua,
      libraryQr.id as string,
    );
    const skipTracking = isAutomatedScanner(ua);

    if (!skipTracking) {
      after(async () => {
        try {
          await admin.from("qr_scans").insert({
            qr_id: libraryQr.id,
            visitor_hash: hash,
            country: geo.country,
            region: geo.region,
            city: geo.city,
            device_type: device.device_type,
            os: device.os,
            browser: device.browser,
            user_agent: ua?.slice(0, 512) ?? null,
            referrer: referrer?.slice(0, 512) ?? null,
            success: true,
          });

          await admin.rpc("refresh_library_scan_counters", {
            p_qr_id: libraryQr.id,
          });
        } catch {
          // Tracking must not block or fail the redirect.
        }
      });
    }

    return NextResponse.redirect(target, 302);
  }

  const { data: campaign, error } = await admin
    .from("campaigns")
    .select("*")
    .eq("short_code", code)
    .maybeSingle();

  if (error) {
    return scanError(503, "Temporarily unavailable", "Please try again later.");
  }
  if (!campaign) {
    return scanError(404, "QR code not found", "This link is missing or was deleted.");
  }

  if (campaign.type !== "dynamic") {
    return scanError(
      400,
      "Static QR code",
      "This code does not use a redirect.",
    );
  }

  if (campaign.status !== "live") {
    return scanError(
      410,
      "QR code is not active",
      "This campaign is not currently redirecting.",
    );
  }

  const campaignTarget = safeDestination(campaign.destination_url);
  if (!campaignTarget) {
    return scanError(
      422,
      "Destination unavailable",
      "This QR code does not have a valid destination right now.",
    );
  }

  const hash = visitorHash(ip === "unknown" ? null : ip, ua, campaign.id);
  const target = appendUtmParams(campaignTarget, {
    utm_source: campaign.utm_source,
    utm_medium: campaign.utm_medium,
    utm_campaign: campaign.utm_campaign,
    utm_term: campaign.utm_term,
    utm_content: campaign.utm_content,
  });

  after(async () => {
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
      // Tracking must not block or fail the redirect.
    }
  });

  return NextResponse.redirect(target, 302);
}
