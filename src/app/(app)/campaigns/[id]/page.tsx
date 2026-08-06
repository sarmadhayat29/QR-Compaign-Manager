import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCampaign } from "@/features/campaigns/actions";
import { QrPreviewCard } from "@/features/campaigns/qr-preview-card";
import { DeleteCampaignButton } from "@/features/campaigns/delete-campaign-button";
import { CampaignStatusActions } from "@/features/campaigns/campaign-status-actions";
import { getCampaignAnalytics } from "@/features/analytics/queries";
import {
  BreakdownBarChart,
  BreakdownPieChart,
  ScanDistributionChart,
  ScansTrendChart,
} from "@/features/analytics/charts-dynamic";
import { SmartRecommendationsPanel } from "@/features/analytics/recommendation-panel";
import { generateCampaignRecommendations } from "@/features/analytics/recommendations";
import { RunHealthCheckButton } from "@/features/health/run-health-button";
import { CAMPAIGN_STATUS_LABELS } from "@/lib/constants";
import { campaignRedirectUrl } from "@/lib/qr";
import { requireWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

function healthBadgeVariant(status: string) {
  if (status === "critical") return "destructive" as const;
  if (status === "warning") return "secondary" as const;
  if (status === "healthy") return "outline" as const;
  return "secondary" as const;
}

function formatReferrer(raw: string | null) {
  if (!raw?.trim()) return "—";
  try {
    return new URL(raw).hostname.replace(/^www\./, "") || "—";
  } catch {
    return raw.length > 36 ? `${raw.slice(0, 36)}…` : raw;
  }
}

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspace();
  const result = await getCampaign(id);
  if (!result.ok) notFound();

  const campaign = result.data;
  const clientName =
    campaign.clients && !Array.isArray(campaign.clients)
      ? campaign.clients.name
      : "Client";

  const analytics = await getCampaignAnalytics(ctx.agency.id, id);
  const recommendations =
    campaign.type === "dynamic"
      ? await generateCampaignRecommendations({ campaign, analytics })
      : null;

  const wow =
    analytics.scansLastWeek === 0
      ? null
      : Math.round(
          ((analytics.scansThisWeek - analytics.scansLastWeek) /
            analytics.scansLastWeek) *
            100,
        );

  return (
    <div>
      <PageHeader
        title={campaign.name}
        description={`${clientName} · ${campaign.type} QR`}
        actions={
          <div className="flex flex-wrap gap-2">
            <RunHealthCheckButton campaignId={id} />
            <Button variant="outline" nativeButton={false} render={<Link href={`/campaigns/${id}/edit`} />}>
              Edit
            </Button>
            <DeleteCampaignButton campaignId={id} />
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant="secondary">
          {CAMPAIGN_STATUS_LABELS[campaign.status] ?? campaign.status}
        </Badge>
        <Badge variant={healthBadgeVariant(campaign.health_status)}>
          health: {campaign.health_status}
        </Badge>
        <CampaignStatusActions campaign={campaign} />
      </div>

      {campaign.health_message ? (
        <Card className="mb-4 border-amber-500/30">
          <CardContent className="pt-4 text-sm">
            <p className="font-medium">Health</p>
            <p className="text-muted-foreground">{campaign.health_message}</p>
            {campaign.health_checked_at ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Checked {new Date(campaign.health_checked_at).toLocaleString()}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total scans</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{analytics.totalScans}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unique scanners</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {analytics.uniqueScanners}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>This week</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {analytics.scansThisWeek}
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
      </div>

      {recommendations ? (
        <div className="mb-4">
          <SmartRecommendationsPanel
            result={recommendations}
            title="Smart recommendations"
          />
        </div>
      ) : null}

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <QrPreviewCard campaign={campaign} />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Destination</CardTitle>
            <CardDescription>
              Edit anytime without reprinting the QR
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {campaign.type === "dynamic" ? (
              <>
                <p className="break-all font-mono text-xs">
                  {campaign.destination_url}
                </p>
                <p className="text-muted-foreground">
                  Public redirect:{" "}
                  <span className="font-mono text-foreground">
                    {campaignRedirectUrl(campaign.short_code)}
                  </span>
                </p>
                <p className="text-muted-foreground">
                  UTMs: {campaign.utm_source || "—"} / {campaign.utm_medium || "—"} /{" "}
                  {campaign.utm_campaign || "—"}
                </p>
              </>
            ) : (
              <p className="break-all whitespace-pre-wrap">{campaign.static_content}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mb-4">
        <ScansTrendChart
          data={analytics.daily}
          title="Campaign scan trend"
          description="Last 14 days · scans vs approximate uniques"
        />
      </div>

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <ScanDistributionChart
          title="Hours of day"
          description="When scanners engage most"
          data={analytics.hoursOfDay}
          tickEvery={3}
        />
        <ScanDistributionChart
          title="Day of week"
          description="Strongest scan days"
          data={analytics.daysOfWeek}
        />
      </div>

      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <BreakdownPieChart title="Devices" data={analytics.devices} />
        <BreakdownBarChart title="Countries" data={analytics.countries} />
        <BreakdownBarChart title="Cities" data={analytics.cities} />
      </div>

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <BreakdownBarChart
          title="Browsers"
          description="Top browsers from successful scans"
          data={analytics.browsers}
        />
        <BreakdownBarChart
          title="Referrers"
          description="Where traffic arrived from"
          data={analytics.referrers}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent scans</CardTitle>
          <CardDescription>Latest successful redirects</CardDescription>
        </CardHeader>
        <CardContent>
          {analytics.recentScans.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No scans yet. Set status to Live and open the redirect URL.
            </p>
          ) : (
            <div className="rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Device</TableHead>
                    <TableHead>Browser</TableHead>
                    <TableHead>Referrer</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analytics.recentScans.map((scan) => (
                    <TableRow key={scan.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {new Date(scan.scanned_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {[scan.city, scan.country].filter(Boolean).join(", ") || "—"}
                      </TableCell>
                      <TableCell>{scan.device_type ?? "—"}</TableCell>
                      <TableCell>{scan.browser ?? "—"}</TableCell>
                      <TableCell className="max-w-[10rem] truncate text-muted-foreground">
                        {formatReferrer(scan.referrer)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
