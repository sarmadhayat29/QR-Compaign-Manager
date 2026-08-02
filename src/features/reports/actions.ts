"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace, canManageCampaigns } from "@/lib/workspace";
import { getInsightsProvider } from "@/features/insights";
import { getAgencyAnalytics, startOfWeek } from "@/features/analytics/queries";
import {
  assertCanGenerateSummary,
  getInsightUsage,
  incrementInsightUsage,
} from "@/features/reports/usage";
import { getPlanLimits } from "@/lib/plans";
import type { Campaign, Client, InsightRecommendation, Report } from "@/types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type ReportWithRelations = Report & {
  clients?: { name: string } | null;
  report_shares?: Array<{
    id: string;
    token: string;
    expires_at: string | null;
    revoked_at: string | null;
    created_at: string;
  }>;
};

function formatPeriodLabel(start: Date, end: Date) {
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  };
  return `${start.toLocaleDateString("en-US", opts)} – ${end.toLocaleDateString("en-US", opts)}`;
}

export async function listReports(): Promise<ActionResult<ReportWithRelations[]>> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reports")
      .select("*, clients(name)")
      .eq("agency_id", agency.id)
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as ReportWithRelations[] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load reports" };
  }
}

export async function getReport(id: string): Promise<ActionResult<ReportWithRelations>> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reports")
      .select("*, clients(name), report_shares(*)")
      .eq("id", id)
      .eq("agency_id", agency.id)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Report not found" };
    return { ok: true, data: data as ReportWithRelations };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load report" };
  }
}

export async function getReportUsage(): Promise<
  ActionResult<{ used: number; limit: number }>
> {
  try {
    const { agency } = await requireWorkspace();
    const used = await getInsightUsage(agency.id);
    const limit = getPlanLimits(agency.plan).aiSummariesPerMonth;
    return {
      ok: true,
      data: { used, limit: Number.isFinite(limit) ? limit : -1 },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load usage" };
  }
}

export async function createReportAction(input: {
  clientId?: string | null;
  title?: string;
}): Promise<ActionResult<Report>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to create reports." };
    }

    await assertCanGenerateSummary(ctx.agency.id, ctx.agency.plan);

    const supabase = await createClient();
    let client: Client | null = null;

    if (input.clientId) {
      const { data } = await supabase
        .from("clients")
        .select("*")
        .eq("id", input.clientId)
        .eq("agency_id", ctx.agency.id)
        .maybeSingle();
      if (!data) return { ok: false, error: "Client not found" };
      client = data as Client;
    }

    let campaignQuery = supabase
      .from("campaigns")
      .select("*")
      .eq("agency_id", ctx.agency.id);
    if (input.clientId) {
      campaignQuery = campaignQuery.eq("client_id", input.clientId);
    }
    const { data: campaignRows, error: campaignError } = await campaignQuery;
    if (campaignError) return { ok: false, error: campaignError.message };

    const campaigns = (campaignRows ?? []) as Campaign[];
    const analytics = await getAgencyAnalytics(ctx.agency.id, campaigns);

    // Scope analytics-ish metrics to selected campaigns by filtering ranked lists
    const campaignIds = new Set(campaigns.map((c) => c.id));
    const topCampaigns = analytics.topCampaigns.filter((c) => campaignIds.has(c.id));
    const lowCampaigns = analytics.lowCampaigns.filter((c) => campaignIds.has(c.id));
    const needsAttention = analytics.needsAttention.filter((c) =>
      campaignIds.has(c.id),
    );

    const weekStart = startOfWeek();
    const periodEnd = new Date();
    const periodLabel = formatPeriodLabel(weekStart, periodEnd);

    const insights = await getInsightsProvider().generate({
      campaigns,
      scansThisWeek: analytics.scansThisWeek,
      scansLastWeek: analytics.scansLastWeek,
      periodLabel: client
        ? `${periodLabel} (${client.name})`
        : periodLabel,
    });

    // If client-scoped, recompute week scans for that client only
    let scansThisWeek = analytics.scansThisWeek;
    let scansLastWeek = analytics.scansLastWeek;
    let uniquesThisWeek = analytics.uniquesThisWeek;

    if (input.clientId) {
      const lastWeekStart = new Date(weekStart);
      lastWeekStart.setDate(lastWeekStart.getDate() - 7);
      const ids = campaigns.map((c) => c.id);
      if (ids.length === 0) {
        scansThisWeek = 0;
        scansLastWeek = 0;
        uniquesThisWeek = 0;
      } else {
        const { data: weekScans } = await supabase
          .from("scans")
          .select("visitor_hash, scanned_at, campaign_id")
          .eq("agency_id", ctx.agency.id)
          .in("campaign_id", ids)
          .eq("success", true)
          .gte("scanned_at", lastWeekStart.toISOString());

        const rows = weekScans ?? [];
        const thisWeek = rows.filter((s) => s.scanned_at >= weekStart.toISOString());
        const lastWeek = rows.filter(
          (s) =>
            s.scanned_at >= lastWeekStart.toISOString() &&
            s.scanned_at < weekStart.toISOString(),
        );
        scansThisWeek = thisWeek.length;
        scansLastWeek = lastWeek.length;
        uniquesThisWeek = new Set(
          thisWeek.map((s) => s.visitor_hash).filter(Boolean),
        ).size;

        const scopedInsights = await getInsightsProvider().generate({
          campaigns,
          scansThisWeek,
          scansLastWeek,
          periodLabel: `${periodLabel} (${client!.name})`,
        });
        insights.executiveSummary = scopedInsights.executiveSummary;
        insights.recommendations = scopedInsights.recommendations;
        insights.provider = scopedInsights.provider;
      }
    }

    const title =
      input.title?.trim() ||
      (client
        ? `${client.name} — Weekly campaign report`
        : "Weekly agency campaign report");

    const metrics = {
      scans: scansThisWeek,
      uniques: uniquesThisWeek,
      scansLastPeriod: scansLastWeek,
      liveCampaigns: campaigns.filter((c) => c.status === "live").length,
      criticalIssues: campaigns.filter((c) => c.health_status === "critical").length,
      topCampaigns: topCampaigns.slice(0, 5),
      lowCampaigns: lowCampaigns.slice(0, 5),
      healthAlerts: needsAttention.map((n) => ({
        name: n.name,
        message: n.reason,
        severity: n.severity,
      })),
      provider: insights.provider,
      periodLabel,
    };

    const { data: report, error } = await supabase
      .from("reports")
      .insert({
        agency_id: ctx.agency.id,
        client_id: input.clientId || null,
        title,
        period_start: weekStart.toISOString().slice(0, 10),
        period_end: periodEnd.toISOString().slice(0, 10),
        summary_markdown: insights.executiveSummary,
        recommendations_json: insights.recommendations,
        metrics_json: metrics,
        created_by: ctx.userId,
      })
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };

    await incrementInsightUsage(ctx.agency.id);

    revalidatePath("/reports");
    revalidatePath("/dashboard");
    revalidatePath("/onboarding");

    return { ok: true, data: report as Report };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to create report",
    };
  }
}

export async function deleteReportAction(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "Permission denied." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("reports")
      .delete()
      .eq("id", id)
      .eq("agency_id", ctx.agency.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/reports");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete report" };
  }
}

export async function createShareLinkAction(
  reportId: string,
  expiresInDays?: number,
): Promise<ActionResult<{ token: string; url: string }>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "Permission denied." };
    }

    const supabase = await createClient();
    const { data: report } = await supabase
      .from("reports")
      .select("id")
      .eq("id", reportId)
      .eq("agency_id", ctx.agency.id)
      .maybeSingle();

    if (!report) return { ok: false, error: "Report not found" };

    const expires_at =
      expiresInDays && expiresInDays > 0
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const { data, error } = await supabase
      .from("report_shares")
      .insert({
        report_id: reportId,
        expires_at,
      })
      .select("token")
      .single();

    if (error) return { ok: false, error: error.message };

    const base =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

    revalidatePath(`/reports/${reportId}`);
    return {
      ok: true,
      data: { token: data.token, url: `${base}/share/${data.token}` },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to create share link",
    };
  }
}

export async function revokeShareLinkAction(shareId: string): Promise<ActionResult> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "Permission denied." };
    }

    const supabase = await createClient();
    const { data: share } = await supabase
      .from("report_shares")
      .select("id, report_id, reports!inner(agency_id)")
      .eq("id", shareId)
      .maybeSingle();

    const report = share?.reports as { agency_id: string } | { agency_id: string }[] | null;
    const agencyId = Array.isArray(report) ? report[0]?.agency_id : report?.agency_id;
    if (!share || agencyId !== ctx.agency.id) {
      return { ok: false, error: "Share link not found" };
    }

    const { error } = await supabase
      .from("report_shares")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", shareId);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/reports");
    return { ok: true, data: undefined };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to revoke share link",
    };
  }
}

export async function getReportPdfData(reportId: string): Promise<
  ActionResult<{
    title: string;
    agencyName: string;
    clientName: string | null;
    periodLabel: string;
    generatedAt: string;
    summary: string;
    metrics: {
      scans: number;
      uniques: number;
      scansLastPeriod: number;
      liveCampaigns: number;
      criticalIssues: number;
    };
    topCampaigns: Array<{ name: string; scans: number; uniques: number }>;
    lowCampaigns: Array<{ name: string; scans: number }>;
    recommendations: InsightRecommendation[];
    healthAlerts: Array<{ name: string; message: string }>;
  }>
> {
  try {
    const ctx = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reports")
      .select("*, clients(name)")
      .eq("id", reportId)
      .eq("agency_id", ctx.agency.id)
      .maybeSingle();

    if (error || !data) return { ok: false, error: "Report not found" };

    const metrics = (data.metrics_json ?? {}) as Record<string, unknown>;
    const clientName =
      data.clients && !Array.isArray(data.clients)
        ? data.clients.name
        : null;

    return {
      ok: true,
      data: {
        title: data.title,
        agencyName: ctx.agency.name,
        clientName,
        periodLabel: String(metrics.periodLabel ?? `${data.period_start} – ${data.period_end}`),
        generatedAt: new Date(data.created_at).toLocaleString(),
        summary: data.summary_markdown ?? "",
        metrics: {
          scans: Number(metrics.scans ?? 0),
          uniques: Number(metrics.uniques ?? 0),
          scansLastPeriod: Number(metrics.scansLastPeriod ?? 0),
          liveCampaigns: Number(metrics.liveCampaigns ?? 0),
          criticalIssues: Number(metrics.criticalIssues ?? 0),
        },
        topCampaigns: (metrics.topCampaigns as Array<{
          name: string;
          scans: number;
          uniques: number;
        }>) ?? [],
        lowCampaigns: (metrics.lowCampaigns as Array<{ name: string; scans: number }>) ?? [],
        recommendations: (data.recommendations_json ?? []) as InsightRecommendation[],
        healthAlerts:
          (metrics.healthAlerts as Array<{ name: string; message: string }>) ?? [],
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load PDF data" };
  }
}
