import Link from "next/link";
import { PageHeader, StatCard, EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listClients } from "@/features/clients/actions";
import { listCampaigns } from "@/features/campaigns/actions";
import { listReports } from "@/features/reports/actions";
import { getAgencyAnalytics } from "@/features/analytics/queries";
import {
  BreakdownBarChart,
  BreakdownPieChart,
  ScansTrendChart,
} from "@/features/analytics/charts";
import { RunHealthCheckButton } from "@/features/health/run-health-button";
import { requireWorkspace } from "@/lib/workspace";
import { isSupabaseConfigured } from "@/lib/env";
import type { Campaign } from "@/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let totalClients = 0;
  let liveCampaigns = 0;
  let loadError: string | null = null;
  let hasWorkspace = false;
  let analytics = null as Awaited<ReturnType<typeof getAgencyAnalytics>> | null;
  let recentReports: Array<{ id: string; title: string; created_at: string }> = [];

  if (isSupabaseConfigured()) {
    try {
      const ctx = await requireWorkspace();
      hasWorkspace = true;

      const [clientsResult, campaignsResult, reportsResult] = await Promise.all([
        listClients(),
        listCampaigns(),
        listReports(),
      ]);

      if (clientsResult.ok) totalClients = clientsResult.data.length;
      const campaigns = (campaignsResult.ok ? campaignsResult.data : []) as Campaign[];
      liveCampaigns = campaigns.filter((c) => c.status === "live").length;
      analytics = await getAgencyAnalytics(ctx.agency.id, campaigns);
      if (reportsResult.ok) {
        recentReports = reportsResult.data.slice(0, 5).map((r) => ({
          id: r.id,
          title: r.title,
          created_at: r.created_at,
        }));
      }
    } catch (e) {
      loadError = e instanceof Error ? e.message : "Failed to load dashboard";
    }
  }

  const scansThisWeek = analytics?.scansThisWeek ?? 0;
  const scansLastWeek = analytics?.scansLastWeek ?? 0;
  const uniquesThisWeek = analytics?.uniquesThisWeek ?? 0;
  const needsAttention = analytics?.needsAttention.length ?? 0;
  const wow =
    scansLastWeek === 0
      ? null
      : Math.round(((scansThisWeek - scansLastWeek) / scansLastWeek) * 100);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Campaign health, week-over-week performance, and what needs attention."
        actions={
          <div className="flex flex-wrap gap-2">
            <RunHealthCheckButton />
            <Button render={<Link href="/campaigns/new" />}>New campaign</Button>
          </div>
        }
      />

      {loadError ? (
        <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {loadError}
        </p>
      ) : null}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clients" value={String(totalClients)} />
        <StatCard label="Live campaigns" value={String(liveCampaigns)} />
        <StatCard
          label="Scans this week"
          value={String(scansThisWeek)}
          hint={
            wow === null
              ? `${uniquesThisWeek} unique · prev week ${scansLastWeek}`
              : `${uniquesThisWeek} unique · ${wow > 0 ? "+" : ""}${wow}% WoW`
          }
          tone={wow !== null && wow < -20 ? "warning" : "default"}
        />
        <StatCard
          label="Needs attention"
          value={String(needsAttention)}
          tone={needsAttention > 0 ? "warning" : "positive"}
          hint="Health issues, drops, never scanned"
        />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ScansTrendChart data={analytics?.daily ?? []} />
        </div>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Needs attention</CardTitle>
              <CardDescription>Act before clients notice</CardDescription>
            </div>
            <Badge variant="secondary">{needsAttention}</Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {!analytics || analytics.needsAttention.length === 0 ? (
              <EmptyState
                title="All clear"
                description="Broken destinations, scan drops, and never-scanned live campaigns appear here."
              />
            ) : (
              analytics.needsAttention.map((item) => (
                <Link
                  key={item.id}
                  href={`/campaigns/${item.id}`}
                  className="block rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{item.name}</p>
                    <Badge
                      variant={
                        item.severity === "critical" ? "destructive" : "secondary"
                      }
                    >
                      {item.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.reason}</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <BreakdownPieChart
          title="Devices (this week)"
          description="Where people are scanning from"
          data={analytics?.devices ?? []}
        />
        <BreakdownBarChart
          title="Countries (this week)"
          description="From free edge headers when available"
          data={analytics?.countries ?? []}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top campaigns</CardTitle>
            <CardDescription>By scans this week</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(analytics?.topCampaigns ?? []).filter((c) => c.scans > 0).length === 0 ? (
              <p className="text-sm text-muted-foreground">No scans this week yet.</p>
            ) : (
              analytics!.topCampaigns
                .filter((c) => c.scans > 0)
                .map((c, i) => (
                  <Link
                    key={c.id}
                    href={`/campaigns/${c.id}`}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                  >
                    <span>
                      <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                      {c.name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {c.scans} · {c.uniques} unique
                    </span>
                  </Link>
                ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Recent reports</CardTitle>
              <CardDescription>Client-ready summaries</CardDescription>
            </div>
            <Button size="sm" variant="outline" render={<Link href="/reports/new" />}>
              New
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentReports.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No reports yet. Generate one for Monday client updates.
              </p>
            ) : (
              recentReports.map((r) => (
                <Link
                  key={r.id}
                  href={`/reports/${r.id}`}
                  className="block rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                >
                  <p className="font-medium">{r.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lowest live campaigns</CardTitle>
            <CardDescription>Candidates to fix or pause</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(analytics?.lowCampaigns ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No live campaigns yet.</p>
            ) : (
              analytics!.lowCampaigns.map((c) => (
                <Link
                  key={c.id}
                  href={`/campaigns/${c.id}`}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
                >
                  <span>{c.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {c.scans} scans
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {hasWorkspace && totalClients === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Finish setup to activate your workspace"
            description="Create a client, launch two campaigns, run a test scan, and generate your first report."
            action={
              <Button render={<Link href="/onboarding" />}>Start onboarding</Button>
            }
          />
        </div>
      ) : null}
    </div>
  );
}
