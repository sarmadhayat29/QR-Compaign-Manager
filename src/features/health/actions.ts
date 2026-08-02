"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace, canManageCampaigns } from "@/lib/workspace";
import {
  checkDestinationUrl,
  evaluateCampaignRules,
  mergeHealth,
  type HealthCheckResult,
} from "@/features/health/checker";
import { startOfWeek } from "@/features/analytics/queries";
import type { Campaign } from "@/types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function weekScanCounts(
  agencyId: string,
  campaignId: string,
): Promise<{ thisWeek: number; lastWeek: number }> {
  const supabase = await createClient();
  const weekStart = startOfWeek();
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);

  const { count: thisWeek } = await supabase
    .from("scans")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .eq("campaign_id", campaignId)
    .eq("success", true)
    .gte("scanned_at", weekStart.toISOString());

  const { count: lastWeek } = await supabase
    .from("scans")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .eq("campaign_id", campaignId)
    .eq("success", true)
    .gte("scanned_at", lastWeekStart.toISOString())
    .lt("scanned_at", weekStart.toISOString());

  return { thisWeek: thisWeek ?? 0, lastWeek: lastWeek ?? 0 };
}

async function persistHealth(
  agencyId: string,
  campaign: Campaign,
  result: HealthCheckResult,
) {
  const supabase = await createClient();

  await supabase.from("health_checks").insert({
    campaign_id: campaign.id,
    status: result.status,
    http_status: result.httpStatus,
    message: result.message,
  });

  const { error: updateError } = await supabase
    .from("campaigns")
    .update({
      health_status: result.status,
      health_message: result.message,
      health_checked_at: new Date().toISOString(),
    })
    .eq("id", campaign.id)
    .eq("agency_id", agencyId);

  if (updateError) throw new Error(updateError.message);
}

async function evaluateCampaign(
  agencyId: string,
  campaign: Campaign,
): Promise<HealthCheckResult> {
  let destinationResult: HealthCheckResult = {
    status: "unknown",
    httpStatus: null,
    message: "No destination to check",
  };

  if (campaign.type === "dynamic" && campaign.destination_url) {
    destinationResult = await checkDestinationUrl(campaign.destination_url);
  } else if (campaign.type === "static") {
    destinationResult = {
      status: "healthy",
      httpStatus: null,
      message: "Static campaign — no redirect health check",
    };
  }

  const counts = await weekScanCounts(agencyId, campaign.id);
  const rules = evaluateCampaignRules(campaign, {
    scansThisWeek: counts.thisWeek,
    scansLastWeek: counts.lastWeek,
  });

  return mergeHealth(destinationResult, rules);
}

export async function runCampaignHealthCheck(
  campaignId: string,
): Promise<ActionResult<{ status: string; message: string }>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "Permission denied." };
    }

    const supabase = await createClient();
    const { data: campaign, error } = await supabase
      .from("campaigns")
      .select("*")
      .eq("id", campaignId)
      .eq("agency_id", ctx.agency.id)
      .maybeSingle();

    if (error || !campaign) {
      return { ok: false, error: "Campaign not found" };
    }

    const merged = await evaluateCampaign(ctx.agency.id, campaign as Campaign);
    await persistHealth(ctx.agency.id, campaign as Campaign, merged);

    revalidatePath("/dashboard");
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${campaignId}`);

    return {
      ok: true,
      data: { status: merged.status, message: merged.message },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Health check failed",
    };
  }
}

export async function runAgencyHealthChecks(): Promise<
  ActionResult<{ checked: number; issues: number }>
> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "Permission denied." };
    }

    const supabase = await createClient();
    const { data: campaigns, error } = await supabase
      .from("campaigns")
      .select("*")
      .eq("agency_id", ctx.agency.id)
      .eq("type", "dynamic")
      .in("status", ["live", "paused"]);

    if (error) return { ok: false, error: error.message };

    let checked = 0;
    let issues = 0;

    for (const row of campaigns ?? []) {
      const campaign = row as Campaign;
      const merged = await evaluateCampaign(ctx.agency.id, campaign);
      await persistHealth(ctx.agency.id, campaign, merged);
      checked += 1;
      if (merged.status === "critical" || merged.status === "warning") {
        issues += 1;
      }
    }

    revalidatePath("/dashboard");
    revalidatePath("/campaigns");
    return { ok: true, data: { checked, issues } };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Health checks failed",
    };
  }
}
