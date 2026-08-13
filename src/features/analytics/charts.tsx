"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BreakdownItem, DailyPoint } from "@/features/analytics/queries";

const CHART_COLORS = [
  "var(--foreground)",
  "oklch(0.55 0.02 260)",
  "oklch(0.65 0.03 260)",
  "oklch(0.75 0.02 260)",
  "oklch(0.45 0.02 260)",
  "oklch(0.7 0.05 145)",
  "oklch(0.7 0.08 70)",
  "oklch(0.65 0.12 25)",
];

export function ScansTrendChart({
  data,
  title = "Scan trend (14 days)",
  description = "Successful scans and approximate unique scanners",
}: {
  data: DailyPoint[];
  title?: string;
  description?: string;
}) {
  const hasData = data.some((d) => d.scans > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div
            className="h-56 w-full"
            role="img"
            aria-label={`Scan trend. ${data
              .filter((d) => d.scans > 0)
              .map((d) => `${d.date}: ${d.scans} scans, ${d.uniques} unique`)
              .join(". ") || "No scans in this period."}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="scansFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v: string) => v.slice(5)}
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="scans"
                  name="Scans"
                  stroke="currentColor"
                  fill="url(#scansFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="uniques"
                  name="Uniques"
                  stroke="oklch(0.55 0.05 250)"
                  fill="transparent"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            No scan activity in this period yet
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function BreakdownBarChart({
  title,
  description,
  data,
}: {
  title: string;
  description?: string;
  data: BreakdownItem[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          <div className="w-full">
            <div
              className="h-52 w-full"
              role="img"
              aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={72}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="value" name="Scans" radius={[0, 4, 4, 0]} fill="currentColor" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {data.map((item) => (
                <li key={item.label} className="flex justify-between gap-2">
                  <span className="truncate">{item.label}</span>
                  <span className="tabular-nums">{item.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            No breakdown data yet
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function BreakdownPieChart({
  title,
  description,
  data,
}: {
  title: string;
  description?: string;
  data: BreakdownItem[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          <div className="w-full">
            <div
              className="h-52 w-full"
              role="img"
              aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={2}
                  >
                    {data.map((_, index) => (
                      <Cell
                        key={index}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {data.map((item, i) => (
                <li key={item.label} className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                    aria-hidden
                  />
                  {item.label} ({item.value})
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            No device data yet
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Horizontal category chart — good for hours / days of week. */
export function ScanDistributionChart({
  title,
  description,
  data,
  tickEvery = 1,
}: {
  title: string;
  description?: string;
  data: BreakdownItem[];
  tickEvery?: number;
}) {
  const hasData = data.some((d) => d.value > 0);
  const chartData = data.map((d, i) => ({
    ...d,
    short:
      tickEvery > 1 && i % tickEvery !== 0 ? "" : d.label.replace(":00", ""),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="short"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  className="text-muted-foreground"
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
                <Tooltip
                  labelFormatter={(_, payload) =>
                    (payload?.[0]?.payload as BreakdownItem | undefined)?.label ??
                    ""
                  }
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" name="Scans" fill="currentColor" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            No distribution data yet
          </div>
        )}
      </CardContent>
    </Card>
  );
}
