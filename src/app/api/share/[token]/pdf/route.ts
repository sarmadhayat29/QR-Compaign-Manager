import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildReportPdf } from "@/features/reports/pdf";
import { isSupabaseConfigured } from "@/lib/env";
import type { InsightRecommendation } from "@/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const { token } = await context.params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_shared_report", {
    share_token: token,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (row.revoked_at) {
    return NextResponse.json({ error: "Link revoked" }, { status: 410 });
  }
  if (row.expires_at && new Date(row.expires_at) < new Date()) {
    return NextResponse.json({ error: "Link expired" }, { status: 410 });
  }

  const metrics = (row.metrics_json ?? {}) as Record<string, unknown>;
  const bytes = await buildReportPdf({
    title: row.title,
    agencyName: row.agency_name,
    clientName: row.client_name,
    periodLabel: String(metrics.periodLabel ?? `${row.period_start} – ${row.period_end}`),
    generatedAt: new Date(row.created_at).toLocaleString(),
    summary: row.summary_markdown ?? "",
    metrics: {
      scans: Number(metrics.scans ?? 0),
      uniques: Number(metrics.uniques ?? 0),
      scansLastPeriod: Number(metrics.scansLastPeriod ?? 0),
      liveCampaigns: Number(metrics.liveCampaigns ?? 0),
      criticalIssues: Number(metrics.criticalIssues ?? 0),
    },
    topCampaigns:
      (metrics.topCampaigns as Array<{
        name: string;
        scans: number;
        uniques: number;
      }>) ?? [],
    lowCampaigns:
      (metrics.lowCampaigns as Array<{ name: string; scans: number }>) ?? [],
    recommendations: (row.recommendations_json ?? []) as InsightRecommendation[],
    healthAlerts:
      (metrics.healthAlerts as Array<{ name: string; message: string }>) ?? [],
  });

  const filename = `${String(row.title).replace(/[^\w\-]+/g, "_").slice(0, 60)}.pdf`;

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
