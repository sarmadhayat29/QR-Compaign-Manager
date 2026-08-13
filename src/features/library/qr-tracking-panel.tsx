"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/shared/page-header";
import {
  BreakdownBarChart,
  BreakdownPieChart,
  ScansTrendChart,
} from "@/features/analytics/charts-dynamic";
import { ANALYTICS_RANGES } from "./scan-stats";
import type { AnalyticsRange, QrScanStats } from "./types";
import { cn } from "@/lib/utils";

function formatWhenShort(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function QrTrackingPanel({
  qrId,
  stats,
  range,
  redirectUrl,
  error,
}: {
  qrId: string;
  stats: QrScanStats | null;
  range: AnalyticsRange;
  redirectUrl: string;
  error?: string | null;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(redirectUrl);
      setCopied(true);
      toast.success("Redirect URL copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy");
    }
  }

  if (error || !stats) {
    return (
      <section id="analytics" className="scroll-mt-24">
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-base">Analytics unavailable</CardTitle>
            <CardDescription>
              {error ?? "Scan records could not be loaded for this QR."}
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    );
  }

  const empty = stats.totalScans === 0;
  const peak = stats.daily.reduce(
    (best, day) => (day.scans > best.scans ? day : best),
    { date: "", scans: 0, uniques: 0 },
  );

  return (
    <section id="analytics" className="scroll-mt-24 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Analytics
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground text-pretty">
            Unique scans count distinct hashed IP + browser combinations on this
            QR — not individual people. Location appears only when the host
            (for example Vercel) provides it.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void copyLink()}>
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          Copy redirect URL
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total scans" value={String(stats.totalScans)} />
        <StatCard label="Unique scans" value={String(stats.uniqueScanners)} />
        <StatCard
          label="Status"
          value={stats.isActive ? "Active" : "Paused"}
          tone={stats.isActive ? "positive" : "warning"}
        />
        <StatCard label="First scan" value={empty ? "—" : formatWhenShort(stats.firstScannedAt)} />
        <StatCard label="Latest scan" value={empty ? "—" : formatWhenShort(stats.lastScannedAt)} />
      </div>

      {empty ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">No scans yet.</CardTitle>
            <CardDescription>
              Scanning the printed QR — or opening the Vyru redirect URL —
              starts collecting data. The destination can change later; the
              printed code does not need to change.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Redirect URL</p>
            <p className="break-all font-mono text-xs">{redirectUrl}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            {ANALYTICS_RANGES.map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={range === item.id ? "default" : "outline"}
                nativeButton={false}
                render={
                  <Link
                    href={`/my-qr/${qrId}?range=${item.id}#analytics`}
                    scroll
                  />
                }
              >
                {item.label}
              </Button>
            ))}
          </div>

          {stats.rangeTruncated ? (
            <p className="text-xs text-muted-foreground">
              Showing the first {stats.rangeScans.toLocaleString()} scans in
              this range. Summary totals still use the full record count.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              This period: {stats.rangeScans} scan
              {stats.rangeScans === 1 ? "" : "s"} · {stats.rangeUniques} unique
            </p>
          )}

          <ScansTrendChart
            data={stats.daily}
            title={`Scan trend (${ANALYTICS_RANGES.find((r) => r.id === range)?.label ?? "period"})`}
            description="Successful scans and approximate unique scanners"
          />
          {peak.scans > 0 ? (
            <p className="text-xs text-muted-foreground">
              Highest day: {peak.date} · {peak.scans} scan
              {peak.scans === 1 ? "" : "s"} ({peak.uniques} unique)
            </p>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-3">
            <BreakdownPieChart
              title="Devices"
              description="From the scanner user-agent"
              data={stats.devices}
            />
            <BreakdownBarChart
              title="Browsers"
              data={stats.browsers}
            />
            <BreakdownBarChart
              title="Operating systems"
              data={stats.operatingSystems}
            />
          </div>

          {stats.countries.length > 0 || stats.regions.length > 0 || stats.cities.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {stats.countries.length > 0 ? (
                <BreakdownList title="Countries" items={stats.countries} />
              ) : null}
              {stats.regions.length > 0 ? (
                <BreakdownList title="Regions" items={stats.regions} />
              ) : null}
              {stats.cities.length > 0 ? (
                <BreakdownList title="Cities" items={stats.cities} />
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Location is not available for these scans. It is only recorded
              when the deployment platform sends geo headers.
            </p>
          )}

          {stats.referrers.length > 0 ? (
            <BreakdownList title="Referrers" items={stats.referrers} />
          ) : (
            <p className="text-xs text-muted-foreground">
              No referrer was sent with these scans (typical for camera QR
              scanners).
            </p>
          )}

          <div>
            <h3 className="text-sm font-medium">Recent scans</h3>
            <ul className="mt-2 divide-y divide-border rounded-lg border border-border overflow-x-hidden">
              {stats.recent.map((scan) => (
                <li
                  key={scan.id}
                  className="flex flex-col gap-1 px-3 py-2 text-xs sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-2"
                >
                  <span className="text-muted-foreground">
                    {new Date(scan.scanned_at).toLocaleString()}
                  </span>
                  <span className="font-medium">
                    {[scan.device_type, scan.browser, scan.os]
                      .filter(Boolean)
                      .join(" · ") || "Unknown device"}
                  </span>
                  <span className="text-muted-foreground">
                    {[scan.city, scan.region, scan.country]
                      .filter(Boolean)
                      .join(", ") || "Location unavailable"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

function BreakdownList({
  title,
  items,
}: {
  title: string;
  items: Array<{ label: string; value: number }>;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-2">
              <span className={cn("truncate text-sm")}>{item.label}</span>
              <Badge variant="secondary" className="font-normal tabular-nums">
                {item.value}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
