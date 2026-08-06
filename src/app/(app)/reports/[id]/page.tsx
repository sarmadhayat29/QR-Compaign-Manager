import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getReport } from "@/features/reports/actions";
import { ReportDocument } from "@/features/reports/report-document";
import { ShareControls } from "@/features/reports/share-controls";
import { DeleteReportButton } from "@/features/reports/delete-report-button";
import { requireWorkspace } from "@/lib/workspace";
import { getEnv } from "@/lib/env";
import type { InsightRecommendation } from "@/types";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspace();
  const result = await getReport(id);
  if (!result.ok) notFound();

  const report = result.data;
  const metrics = (report.metrics_json ?? {}) as Record<string, unknown>;
  const clientName =
    report.clients && !Array.isArray(report.clients)
      ? report.clients.name
      : null;
  const appUrl = getEnv().NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const shares = (report.report_shares ?? []).filter(Boolean);

  return (
    <div>
      <PageHeader
        title={report.title}
        description="Review, download PDF, or share a private client link."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button nativeButton={false} render={<Link href={`/api/reports/${id}/pdf`} />}>
              Download PDF
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/reports" />}>
              All reports
            </Button>
            <DeleteReportButton reportId={id} />
          </div>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_280px]">
        <ReportDocument
          report={{
            title: report.title,
            agencyName: ctx.agency.name,
            clientName,
            periodLabel: String(
              metrics.periodLabel ?? `${report.period_start} – ${report.period_end}`,
            ),
            generatedAt: new Date(report.created_at).toLocaleString(),
            summary: report.summary_markdown ?? "",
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
            recommendations: (report.recommendations_json ??
              []) as InsightRecommendation[],
            healthAlerts:
              (metrics.healthAlerts as Array<{
                name: string;
                message: string;
                severity?: string;
              }>) ?? [],
          }}
        />

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Share with client</CardTitle>
            <CardDescription>
              Private link — no login required. Revoke anytime.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ShareControls
              reportId={id}
              shares={shares}
              appUrl={appUrl}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
