import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured, getEnv } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-meta";
import {
  checkDestinationUrl,
  evaluateCampaignRules,
  mergeHealth,
  type HealthCheckResult,
} from "@/features/health/checker";
import type { Campaign } from "@/types";

/**
 * Optional cron-friendly health runner.
 * Protect with CRON_SECRET (free env var) — no paid scheduler required.
 * Example: GET /api/health/run?agencyId=...  Header: Authorization: Bearer <CRON_SECRET>
 */
export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const ip = getClientIp(request) ?? "unknown";
  const limited = rateLimit(`health:ip:${ip}`, 10, 60_000);
  if (!limited.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const env = getEnv();
  const secret = process.env.CRON_SECRET;
  // Require secret in production; allow open in local when unset
  if (process.env.NODE_ENV === "production" && !secret) {
    return NextResponse.json(
      { error: "CRON_SECRET must be set in production" },
      { status: 503 },
    );
  }
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const { searchParams } = new URL(request.url);
  const agencyId = searchParams.get("agencyId");
  if (!agencyId) {
    return NextResponse.json({ error: "agencyId required" }, { status: 400 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Admin client unavailable" },
      { status: 503 },
    );
  }

  const { data: campaigns, error } = await admin
    .from("campaigns")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("type", "dynamic")
    .in("status", ["live", "paused"]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const weekStart = new Date();
  const day = weekStart.getDay();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((day + 6) % 7));
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);

  let checked = 0;
  let issues = 0;

  for (const row of campaigns ?? []) {
    const campaign = row as Campaign;
    let destination: HealthCheckResult = {
      status: "unknown",
      httpStatus: null,
      message: "No destination",
    };
    if (campaign.destination_url) {
      destination = await checkDestinationUrl(campaign.destination_url);
    }

    const { count: thisWeek } = await admin
      .from("scans")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", campaign.id)
      .gte("scanned_at", weekStart.toISOString());
    const { count: lastWeek } = await admin
      .from("scans")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", campaign.id)
      .gte("scanned_at", lastWeekStart.toISOString())
      .lt("scanned_at", weekStart.toISOString());

    const rules = evaluateCampaignRules(campaign, {
      scansThisWeek: thisWeek ?? 0,
      scansLastWeek: lastWeek ?? 0,
    });
    const merged = mergeHealth(destination, rules);

    await admin.from("health_checks").insert({
      campaign_id: campaign.id,
      status: merged.status,
      http_status: merged.httpStatus,
      message: merged.message,
    });
    await admin
      .from("campaigns")
      .update({
        health_status: merged.status,
        health_message: merged.message,
        health_checked_at: new Date().toISOString(),
      })
      .eq("id", campaign.id);

    checked += 1;
    if (merged.status === "warning" || merged.status === "critical") issues += 1;
  }

  return NextResponse.json({
    ok: true,
    checked,
    issues,
    app: env.NEXT_PUBLIC_APP_NAME ?? "Pulse",
  });
}
