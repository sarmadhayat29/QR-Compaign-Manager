import { createClient } from "@/lib/supabase/server";
import type { Campaign, HealthStatus } from "@/types";

export interface DailyPoint {
  date: string;
  scans: number;
  uniques: number;
}

export interface BreakdownItem {
  label: string;
  value: number;
}

export interface CampaignRankItem {
  id: string;
  name: string;
  scans: number;
  uniques: number;
  health_status: HealthStatus;
  status: string;
}

export interface AgencyAnalytics {
  scansThisWeek: number;
  scansLastWeek: number;
  uniquesThisWeek: number;
  daily: DailyPoint[];
  devices: BreakdownItem[];
  countries: BreakdownItem[];
  topCampaigns: CampaignRankItem[];
  lowCampaigns: CampaignRankItem[];
  needsAttention: Array<{
    id: string;
    name: string;
    reason: string;
    severity: "warning" | "critical" | "info";
  }>;
}

export interface CampaignAnalytics {
  totalScans: number;
  uniqueScanners: number;
  scansThisWeek: number;
  scansLastWeek: number;
  daily: DailyPoint[];
  devices: BreakdownItem[];
  countries: BreakdownItem[];
  cities: BreakdownItem[];
  recentScans: Array<{
    id: string;
    scanned_at: string;
    country: string | null;
    city: string | null;
    device_type: string | null;
    browser: string | null;
  }>;
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function startOfWeek(d = new Date()) {
  const date = startOfDay(d);
  const day = date.getDay();
  const diff = (day + 6) % 7;
  date.setDate(date.getDate() - diff);
  return date;
}

function dateKey(iso: string) {
  return iso.slice(0, 10);
}

function emptyDailySeries(days: number): DailyPoint[] {
  const out: DailyPoint[] = [];
  const today = startOfDay(new Date());
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ date: d.toISOString().slice(0, 10), scans: 0, uniques: 0 });
  }
  return out;
}

function tally(
  rows: Array<{ key: string | null }>,
  limit = 8,
): BreakdownItem[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    const label = row.key?.trim() || "Unknown";
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export async function getAgencyAnalytics(
  agencyId: string,
  campaigns: Campaign[],
): Promise<AgencyAnalytics> {
  const supabase = await createClient();
  const weekStart = startOfWeek();
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const seriesStart = new Date();
  seriesStart.setDate(seriesStart.getDate() - 13);
  seriesStart.setHours(0, 0, 0, 0);

  const { data: scans } = await supabase
    .from("scans")
    .select("id, campaign_id, scanned_at, visitor_hash, device_type, country, city, success")
    .eq("agency_id", agencyId)
    .eq("success", true)
    .gte("scanned_at", seriesStart.toISOString())
    .order("scanned_at", { ascending: true })
    .limit(5000);

  const rows = scans ?? [];
  const weekStartIso = weekStart.toISOString();
  const lastWeekStartIso = lastWeekStart.toISOString();

  const thisWeekRows = rows.filter((s) => s.scanned_at >= weekStartIso);
  const lastWeekRows = rows.filter(
    (s) => s.scanned_at >= lastWeekStartIso && s.scanned_at < weekStartIso,
  );

  const uniqueSet = (list: typeof rows) =>
    new Set(list.map((s) => s.visitor_hash).filter(Boolean)).size;

  const daily = emptyDailySeries(14);
  const dailyMap = new Map(daily.map((d) => [d.date, d]));
  const uniquesByDay = new Map<string, Set<string>>();

  for (const s of rows) {
    const key = dateKey(s.scanned_at);
    const point = dailyMap.get(key);
    if (point) point.scans += 1;
    if (s.visitor_hash) {
      if (!uniquesByDay.has(key)) uniquesByDay.set(key, new Set());
      uniquesByDay.get(key)!.add(s.visitor_hash);
    }
  }
  for (const [key, set] of uniquesByDay) {
    const point = dailyMap.get(key);
    if (point) point.uniques = set.size;
  }

  const scansByCampaign = new Map<string, number>();
  const uniquesByCampaign = new Map<string, Set<string>>();
  for (const s of thisWeekRows) {
    scansByCampaign.set(s.campaign_id, (scansByCampaign.get(s.campaign_id) ?? 0) + 1);
    if (s.visitor_hash) {
      if (!uniquesByCampaign.has(s.campaign_id)) {
        uniquesByCampaign.set(s.campaign_id, new Set());
      }
      uniquesByCampaign.get(s.campaign_id)!.add(s.visitor_hash);
    }
  }

  const ranked: CampaignRankItem[] = campaigns
    .filter((c) => c.type === "dynamic")
    .map((c) => ({
      id: c.id,
      name: c.name,
      scans: scansByCampaign.get(c.id) ?? 0,
      uniques: uniquesByCampaign.get(c.id)?.size ?? 0,
      health_status: c.health_status,
      status: c.status,
    }))
    .sort((a, b) => b.scans - a.scans);

  const live = ranked.filter((c) => c.status === "live");
  const topCampaigns = ranked.slice(0, 5);
  const lowCampaigns = [...live].sort((a, b) => a.scans - b.scans).slice(0, 5);

  const needsAttention: AgencyAnalytics["needsAttention"] = [];
  for (const c of campaigns) {
    if (c.health_status === "critical") {
      needsAttention.push({
        id: c.id,
        name: c.name,
        reason: c.health_message ?? "Critical destination issue",
        severity: "critical",
      });
    } else if (c.health_status === "warning") {
      needsAttention.push({
        id: c.id,
        name: c.name,
        reason: c.health_message ?? "Needs review",
        severity: "warning",
      });
    } else if (c.status === "live" && c.total_scans === 0) {
      needsAttention.push({
        id: c.id,
        name: c.name,
        reason: "Live but never scanned",
        severity: "info",
      });
    } else if (c.status === "live" && c.last_scanned_at) {
      const days =
        (Date.now() - new Date(c.last_scanned_at).getTime()) / (1000 * 60 * 60 * 24);
      if (days >= 14 && c.total_scans > 0) {
        needsAttention.push({
          id: c.id,
          name: c.name,
          reason: `No scans in ${Math.floor(days)} days`,
          severity: "warning",
        });
      }
    }
  }

  return {
    scansThisWeek: thisWeekRows.length,
    scansLastWeek: lastWeekRows.length,
    uniquesThisWeek: uniqueSet(thisWeekRows),
    daily,
    devices: tally(thisWeekRows.map((s) => ({ key: s.device_type }))),
    countries: tally(thisWeekRows.map((s) => ({ key: s.country }))),
    topCampaigns,
    lowCampaigns,
    needsAttention: needsAttention.slice(0, 8),
  };
}

export async function getCampaignAnalytics(
  agencyId: string,
  campaignId: string,
): Promise<CampaignAnalytics> {
  const supabase = await createClient();
  const weekStart = startOfWeek();
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const seriesStart = new Date();
  seriesStart.setDate(seriesStart.getDate() - 13);
  seriesStart.setHours(0, 0, 0, 0);

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("total_scans, unique_scanners")
    .eq("id", campaignId)
    .eq("agency_id", agencyId)
    .maybeSingle();

  const { data: scans } = await supabase
    .from("scans")
    .select(
      "id, scanned_at, visitor_hash, device_type, country, city, browser, success",
    )
    .eq("agency_id", agencyId)
    .eq("campaign_id", campaignId)
    .eq("success", true)
    .gte("scanned_at", seriesStart.toISOString())
    .order("scanned_at", { ascending: true })
    .limit(3000);

  const rows = scans ?? [];
  const weekStartIso = weekStart.toISOString();
  const lastWeekStartIso = lastWeekStart.toISOString();
  const thisWeekRows = rows.filter((s) => s.scanned_at >= weekStartIso);
  const lastWeekRows = rows.filter(
    (s) => s.scanned_at >= lastWeekStartIso && s.scanned_at < weekStartIso,
  );

  const daily = emptyDailySeries(14);
  const dailyMap = new Map(daily.map((d) => [d.date, d]));
  const uniquesByDay = new Map<string, Set<string>>();
  for (const s of rows) {
    const key = dateKey(s.scanned_at);
    const point = dailyMap.get(key);
    if (point) point.scans += 1;
    if (s.visitor_hash) {
      if (!uniquesByDay.has(key)) uniquesByDay.set(key, new Set());
      uniquesByDay.get(key)!.add(s.visitor_hash);
    }
  }
  for (const [key, set] of uniquesByDay) {
    const point = dailyMap.get(key);
    if (point) point.uniques = set.size;
  }

  const { data: recent } = await supabase
    .from("scans")
    .select("id, scanned_at, country, city, device_type, browser")
    .eq("campaign_id", campaignId)
    .eq("agency_id", agencyId)
    .order("scanned_at", { ascending: false })
    .limit(20);

  return {
    totalScans: campaign?.total_scans ?? rows.length,
    uniqueScanners: campaign?.unique_scanners ?? 0,
    scansThisWeek: thisWeekRows.length,
    scansLastWeek: lastWeekRows.length,
    daily,
    devices: tally(rows.map((s) => ({ key: s.device_type }))),
    countries: tally(rows.map((s) => ({ key: s.country }))),
    cities: tally(rows.map((s) => ({ key: s.city }))),
    recentScans: (recent ?? []) as CampaignAnalytics["recentScans"],
  };
}
