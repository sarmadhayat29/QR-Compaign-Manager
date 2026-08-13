import type { DailyPoint, BreakdownItem } from "@/features/analytics/queries";
import type { AnalyticsRange, QrScanRow, QrScanStats } from "./types";

export const ANALYTICS_RANGES: { id: AnalyticsRange; label: string }[] = [
  { id: "7", label: "7 days" },
  { id: "30", label: "30 days" },
  { id: "90", label: "90 days" },
  { id: "all", label: "All time" },
];

export const RANGE_FETCH_LIMIT = 5_000;

export function parseAnalyticsRange(raw: unknown): AnalyticsRange {
  if (raw === "7" || raw === "30" || raw === "90" || raw === "all") return raw;
  return "30";
}

export function rangeDayCount(range: AnalyticsRange): number | null {
  if (range === "all") return null;
  return Number(range);
}

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function rangeStartIso(range: AnalyticsRange, now = new Date()): string | null {
  const days = rangeDayCount(range);
  if (!days) return null;
  const start = startOfUtcDay(now);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return start.toISOString();
}

export function emptyDailySeries(
  days: number,
  now = new Date(),
): DailyPoint[] {
  const out: DailyPoint[] = [];
  const today = startOfUtcDay(now);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    out.push({ date: d.toISOString().slice(0, 10), scans: 0, uniques: 0 });
  }
  return out;
}

export function buildDailySeries(
  rows: Array<{ scanned_at: string; visitor_hash: string | null }>,
  range: AnalyticsRange,
  firstScannedAt: string | null,
  now = new Date(),
): DailyPoint[] {
  const days = rangeDayCount(range);
  let series: DailyPoint[];
  if (days) {
    series = emptyDailySeries(days, now);
  } else {
    const first = firstScannedAt
      ? startOfUtcDay(new Date(firstScannedAt))
      : startOfUtcDay(now);
    const today = startOfUtcDay(now);
    const span = Math.min(
      180,
      Math.max(
        1,
        Math.round((today.getTime() - first.getTime()) / 86_400_000) + 1,
      ),
    );
    series = emptyDailySeries(span, now);
  }

  const map = new Map(series.map((p) => [p.date, p]));
  const uniquesByDay = new Map<string, Set<string>>();
  for (const row of rows) {
    const key = row.scanned_at.slice(0, 10);
    const point = map.get(key);
    if (!point) continue;
    point.scans += 1;
    if (row.visitor_hash) {
      if (!uniquesByDay.has(key)) uniquesByDay.set(key, new Set());
      uniquesByDay.get(key)!.add(row.visitor_hash);
    }
  }
  for (const [key, set] of uniquesByDay) {
    const point = map.get(key);
    if (point) point.uniques = set.size;
  }
  return series;
}

/** Tally parsed UA fields. Empty/unknown labels are kept — they come from real requests. */
export function tallyPresent(
  values: Array<string | null | undefined>,
  limit = 8,
): BreakdownItem[] {
  const map = new Map<string, number>();
  for (const value of values) {
    const label = value?.trim();
    if (!label) continue;
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

/**
 * Location/referrer: only emit labels that were actually present.
 * Missing geo headers must not become a fake "Unknown" country.
 */
export function tallyKnown(
  values: Array<string | null | undefined>,
  limit = 8,
): BreakdownItem[] {
  return tallyPresent(values, limit);
}

export function referrerHost(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "");
    return host || null;
  } catch {
    const trimmed = raw.trim();
    return trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed;
  }
}

export function uniqueHashCount(
  hashes: Array<string | null | undefined>,
): number {
  const set = new Set<string>();
  for (const hash of hashes) {
    if (hash) set.add(hash);
  }
  return set.size;
}

export function assembleQrScanStats(input: {
  range: AnalyticsRange;
  isActive: boolean;
  allTimeScans: number;
  allTimeUniques: number;
  firstScannedAt: string | null;
  lastScannedAt: string | null;
  rangeRows: QrScanRow[];
  recent: QrScanStats["recent"];
  rangeTruncated: boolean;
}): QrScanStats {
  const { rangeRows } = input;
  const daily = buildDailySeries(
    rangeRows,
    input.range,
    input.firstScannedAt,
  );

  return {
    range: input.range,
    isActive: input.isActive,
    totalScans: input.allTimeScans,
    uniqueScanners: input.allTimeUniques,
    firstScannedAt: input.firstScannedAt,
    lastScannedAt: input.lastScannedAt,
    rangeScans: rangeRows.length,
    rangeUniques: uniqueHashCount(rangeRows.map((r) => r.visitor_hash)),
    rangeTruncated: input.rangeTruncated,
    daily,
    devices: tallyPresent(rangeRows.map((r) => r.device_type)),
    browsers: tallyPresent(rangeRows.map((r) => r.browser)),
    operatingSystems: tallyPresent(rangeRows.map((r) => r.os)),
    countries: tallyKnown(rangeRows.map((r) => r.country)),
    regions: tallyKnown(rangeRows.map((r) => r.region)),
    cities: tallyKnown(rangeRows.map((r) => r.city)),
    referrers: tallyKnown(rangeRows.map((r) => referrerHost(r.referrer))),
    recent: input.recent,
  };
}
