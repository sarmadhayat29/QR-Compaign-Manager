import Link from "next/link";
import { Download, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { APP_NAME } from "@/lib/constants";
import { ReportDocument } from "@/features/reports/report-document";
import type { InsightRecommendation } from "@/types";

export const dynamic = "force-dynamic";

export default async function PublicSharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-sm text-muted-foreground">Share links are unavailable.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_shared_report", {
    share_token: token,
  });

  const row = Array.isArray(data) ? data[0] : data;
  let message: string | null = null;

  if (error) message = error.message;
  else if (!row) message = "This share link was not found.";
  else if (row.revoked_at) message = "This share link has been revoked.";
  else if (row.expires_at && new Date(row.expires_at) < new Date()) {
    message = "This share link has expired.";
  }

  if (message || !row) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-6 py-20 text-center">
        <QrCode className="size-6 text-muted-foreground" aria-hidden />
        <h1 className="font-heading text-xl font-semibold">Report unavailable</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    );
  }

  const metrics = (row.metrics_json ?? {}) as Record<string, unknown>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-heading text-sm font-semibold">
            <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
              <QrCode className="size-4" aria-hidden />
            </span>
            {APP_NAME}
          </div>
          <Button
            size="sm"
            variant="outline"
            nativeButton={false} render={<Link href={`/api/share/${token}/pdf`} />}
          >
            <Download className="size-4" />
            Download PDF
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        <ReportDocument
          report={{
            title: row.title,
            agencyName: row.agency_name,
            clientName: row.client_name,
            periodLabel: String(
              metrics.periodLabel ?? `${row.period_start} – ${row.period_end}`,
            ),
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
              (metrics.lowCampaigns as Array<{ name: string; scans: number }>) ??
              [],
            recommendations: (row.recommendations_json ??
              []) as InsightRecommendation[],
            healthAlerts:
              (metrics.healthAlerts as Array<{
                name: string;
                message: string;
                severity?: string;
              }>) ?? [],
          }}
        />
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Shared securely via {APP_NAME}. Ask your agency if you need an updated report.
        </p>
      </main>
    </div>
  );
}
