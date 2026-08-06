import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BreakdownBarChart,
  BreakdownPieChart,
  ScanDistributionChart,
  ScansTrendChart,
} from "@/features/analytics/charts-dynamic";
import { getAgencyAnalytics } from "@/features/analytics/queries";
import { SmartRecommendationsPanel } from "@/features/analytics/recommendation-panel";
import { generateAgencyRecommendations } from "@/features/analytics/recommendations";
import { listCampaigns } from "@/features/campaigns/actions";
import { isSupabaseConfigured } from "@/lib/env";
import { requireWorkspace } from "@/lib/workspace";
import type { Campaign } from "@/types";

export const dynamic = "force-dynamic";

export default async function AgencyAnalyticsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader
          title="Analytics"
          description="Agency-wide scan intelligence and smart recommendations for dynamic QR campaigns."
        />
        <EmptyState
          title="Configure Supabase"
          description="Add free-tier keys to .env.local to load campaign analytics."
        />
      </div>
    );
  }

  const ctx = await requireWorkspace();
  const campaignsResult = await listCampaigns();
  const campaigns = (campaignsResult.ok ? campaignsResult.data : []) as Campaign[];
  const analytics = await getAgencyAnalytics(ctx.agency.id, campaigns);
  const recommendations = await generateAgencyRecommendations({
    campaigns,
    analytics,
  });

  const wow =
    analytics.scansLastWeek === 0
      ? null
      : Math.round(
          ((analytics.scansThisWeek - analytics.scansLastWeek) /
            analytics.scansLastWeek) *
            100,
        );

  const liveDynamic = campaigns.filter(
    (c) => c.type === "dynamic" && c.status === "live",
  ).length;

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Agency-wide scan patterns, campaign rankings, and actionable recommendations."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/campaigns" />}>
              Campaigns
            </Button>
            <Button nativeButton={false} render={<Link href="/reports/new" />}>New report</Button>
          </div>
        }
      />

      {!campaignsResult.ok ? (
        <p className="mb-4 text-sm text-destructive">{campaignsResult.error}</p>
      ) : null}

      {campaignsResult.ok && campaigns.length === 0 ? (
        <EmptyState
          className="mb-6"
          title="No campaigns yet"
          description="Create a dynamic campaign to start collecting scans and recommendations."
          action={
            <Button nativeButton={false} render={<Link href="/campaigns/new" />}>New campaign</Button>
          }
        />
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Scans this week</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {analytics.scansThisWeek}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unique scanners</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {analytics.uniquesThisWeek}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Week over week</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {wow === null ? "—" : `${wow > 0 ? "+" : ""}${wow}%`}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Live dynamic campaigns</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{liveDynamic}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="mb-4">
        <SmartRecommendationsPanel
          result={recommendations}
          title="Smart recommendations"
        />
      </div>

      <div className="mb-4">
        <ScansTrendChart
          data={analytics.daily}
          title="Agency scan trend"
          description="Last 14 days across all campaigns"
        />
      </div>

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <ScanDistributionChart
          title="Hours of day"
          description="When your portfolio gets scanned"
          data={analytics.hoursOfDay}
          tickEvery={3}
        />
        <ScanDistributionChart
          title="Day of week"
          description="Strongest days this week"
          data={analytics.daysOfWeek}
        />
      </div>

      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <BreakdownPieChart title="Devices" data={analytics.devices} />
        <BreakdownBarChart title="Countries" data={analytics.countries} />
        <BreakdownBarChart title="Browsers" data={analytics.browsers} />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top campaigns</CardTitle>
            <CardDescription>Highest scan volume this week</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.topCampaigns.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No dynamic campaigns yet.
              </p>
            ) : (
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campaign</TableHead>
                      <TableHead className="text-right">Scans</TableHead>
                      <TableHead className="text-right">Uniques</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analytics.topCampaigns.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <Link
                            href={`/campaigns/${c.id}`}
                            className="font-medium underline-offset-4 hover:underline"
                          >
                            {c.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {c.scans}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {c.uniques}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Needs attention</CardTitle>
            <CardDescription>Health issues and quiet live QRs</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.needsAttention.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing urgent right now.
              </p>
            ) : (
              <ul className="space-y-3">
                {analytics.needsAttention.map((item) => (
                  <li key={item.id} className="rounded-xl border border-border px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/campaigns/${item.id}`}
                        className="font-heading text-sm font-semibold tracking-tight underline-offset-4 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <span className="text-[11px] text-muted-foreground uppercase">
                        {item.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{item.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
