import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { InsightRecommendation } from "@/types";

export interface ReportViewModel {
  title: string;
  agencyName: string;
  clientName?: string | null;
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
  topCampaigns: Array<{ name: string; scans: number; uniques?: number }>;
  lowCampaigns: Array<{ name: string; scans: number }>;
  recommendations: InsightRecommendation[];
  healthAlerts: Array<{ name: string; message: string; severity?: string }>;
}

export function ReportDocument({ report }: { report: ReportViewModel }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {report.agencyName}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{report.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {report.clientName ? `${report.clientName} · ` : null}
          {report.periodLabel}
        </p>
        <p className="text-xs text-muted-foreground">Generated {report.generatedAt}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Executive summary</CardTitle>
          <CardDescription>Rule-based insights (LLM-ready later)</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-pretty">{report.summary}</p>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Scans", report.metrics.scans],
          ["Uniques", report.metrics.uniques],
          ["Prior period", report.metrics.scansLastPeriod],
          ["Live campaigns", report.metrics.liveCampaigns],
          ["Critical issues", report.metrics.criticalIssues],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      {report.healthAlerts.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Health alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {report.healthAlerts.map((alert, i) => (
              <div
                key={`${alert.name}-${i}`}
                className="rounded-lg border border-border px-3 py-2 text-sm"
              >
                <p className="font-medium">{alert.name}</p>
                <p className="text-muted-foreground">{alert.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top campaigns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {report.topCampaigns.length === 0 ? (
              <p className="text-muted-foreground">No scan leaders this period.</p>
            ) : (
              report.topCampaigns.map((c) => (
                <div key={c.name} className="flex justify-between gap-2">
                  <span>{c.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {c.scans}
                    {typeof c.uniques === "number" ? ` · ${c.uniques} u` : ""}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lowest live campaigns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {report.lowCampaigns.length === 0 ? (
              <p className="text-muted-foreground">No live campaigns.</p>
            ) : (
              report.lowCampaigns.map((c) => (
                <div key={c.name} className="flex justify-between gap-2">
                  <span>{c.name}</span>
                  <span className="tabular-nums text-muted-foreground">{c.scans}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recommended actions</CardTitle>
          <CardDescription>Next steps for the account team</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {report.recommendations.map((rec) => (
            <div key={rec.id} className="rounded-lg border border-border px-3 py-2">
              <div className="mb-1 flex items-center gap-2">
                <Badge
                  variant={
                    rec.severity === "critical"
                      ? "destructive"
                      : rec.severity === "warning"
                        ? "secondary"
                        : "outline"
                  }
                >
                  {rec.severity}
                </Badge>
                <p className="text-sm font-medium">{rec.title}</p>
              </div>
              <p className="text-sm text-muted-foreground">{rec.detail}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
