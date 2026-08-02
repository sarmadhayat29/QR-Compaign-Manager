import { createClient } from "@/lib/supabase/server";
import { getPlanLimits } from "@/lib/plans";
import type { PlanTier } from "@/types";

function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function getInsightUsage(agencyId: string): Promise<number> {
  const supabase = await createClient();
  const key = monthKey();
  const { data } = await supabase
    .from("insight_usage")
    .select("summary_count")
    .eq("agency_id", agencyId)
    .eq("month_key", key)
    .maybeSingle();
  return data?.summary_count ?? 0;
}

export async function assertCanGenerateSummary(
  agencyId: string,
  plan: PlanTier,
): Promise<void> {
  const limit = getPlanLimits(plan).aiSummariesPerMonth;
  if (!Number.isFinite(limit)) return;

  const used = await getInsightUsage(agencyId);
  if (used >= limit) {
    throw new Error(
      `Free plan limit reached: ${limit} summaries this month. Upgrade for unlimited reports.`,
    );
  }
}

export async function incrementInsightUsage(agencyId: string): Promise<void> {
  const supabase = await createClient();
  const key = monthKey();
  const { data: existing } = await supabase
    .from("insight_usage")
    .select("id, summary_count")
    .eq("agency_id", agencyId)
    .eq("month_key", key)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("insight_usage")
      .update({ summary_count: (existing.summary_count ?? 0) + 1 })
      .eq("id", existing.id);
  } else {
    await supabase.from("insight_usage").insert({
      agency_id: agencyId,
      month_key: key,
      summary_count: 1,
    });
  }
}
