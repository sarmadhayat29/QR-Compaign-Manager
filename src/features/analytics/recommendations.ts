import type { Campaign, InsightRecommendation } from "@/types";
import type { AgencyAnalytics, CampaignAnalytics } from "./queries";

/**
 * Smart recommendations for dynamic QR analytics.
 * Rule-based today; swap via setSmartRecommendationProvider for LLM later.
 */

export type SmartRecommendationCategory =
  | "peak_hours"
  | "locations"
  | "campaign_improvement"
  | "low_performance"
  | "seasonal"
  | "devices"
  | "referrers"
  | "health";

export interface SmartRecommendation extends InsightRecommendation {
  category: SmartRecommendationCategory;
  metric?: string;
}

export interface CampaignRecommendationContext {
  campaign: Campaign;
  analytics: CampaignAnalytics;
}

export interface AgencyRecommendationContext {
  campaigns: Campaign[];
  analytics: AgencyAnalytics;
}

export interface SmartRecommendationResult {
  summary: string;
  recommendations: SmartRecommendation[];
  provider: string;
}

export interface SmartRecommendationProvider {
  readonly id: "rules" | "llm";
  forCampaign(
    context: CampaignRecommendationContext,
  ): Promise<SmartRecommendationResult> | SmartRecommendationResult;
  forAgency(
    context: AgencyRecommendationContext,
  ): Promise<SmartRecommendationResult> | SmartRecommendationResult;
}

function wowChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

function share(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export class RuleBasedSmartRecommendationProvider
  implements SmartRecommendationProvider
{
  readonly id = "rules" as const;

  forCampaign(
    context: CampaignRecommendationContext,
  ): SmartRecommendationResult {
    const { campaign, analytics } = context;
    const recs: SmartRecommendation[] = [];
    const totalRecent = analytics.hoursOfDay.reduce((s, h) => s + h.value, 0);

    // Peak scan hours
    if (analytics.peakHour && analytics.peakHour.value >= 3 && totalRecent >= 8) {
      const pct = share(analytics.peakHour.value, totalRecent);
      recs.push({
        id: `peak-hour-${campaign.id}`,
        category: "peak_hours",
        severity: "info",
        title: `Peak scan hour: ${analytics.peakHour.label}`,
        detail: `${pct}% of recent scans happen around ${analytics.peakHour.label}. Schedule staff, promos, or social posts to align with this window.`,
        campaign_id: campaign.id,
        action_label: "Plan around peak",
        metric: analytics.peakHour.label,
      });
    }

    // Peak day of week
    if (analytics.peakDay && analytics.peakDay.value >= 3 && totalRecent >= 8) {
      const pct = share(analytics.peakDay.value, totalRecent);
      recs.push({
        id: `peak-day-${campaign.id}`,
        category: "peak_hours",
        severity: "info",
        title: `Strongest day: ${analytics.peakDay.label}`,
        detail: `${analytics.peakDay.label} accounts for ${pct}% of scans. Prioritize flyer placement and in-store prompts on that day.`,
        campaign_id: campaign.id,
        metric: analytics.peakDay.label,
      });
    }

    // Best performing locations
    if (analytics.topCity && analytics.topCity.value >= 3) {
      recs.push({
        id: `top-city-${campaign.id}`,
        category: "locations",
        severity: "info",
        title: `Best city: ${analytics.topCity.label}`,
        detail: `${analytics.topCity.label} leads with ${analytics.topCity.value} scans${
          analytics.topCountry
            ? ` (${analytics.topCountry.label} overall top country)`
            : ""
        }. Double down on local print and geo-targeted creative there.`,
        campaign_id: campaign.id,
        action_label: "Review placement",
        metric: analytics.topCity.label,
      });
    } else if (analytics.topCountry && analytics.topCountry.value >= 3) {
      recs.push({
        id: `top-country-${campaign.id}`,
        category: "locations",
        severity: "info",
        title: `Top country: ${analytics.topCountry.label}`,
        detail: `${analytics.topCountry.label} drives the most scans. Localize landing copy or offers for that market.`,
        campaign_id: campaign.id,
        metric: analytics.topCountry.label,
      });
    }

    // Device / mobile skew → campaign improvements
    const mobile = analytics.devices.find(
      (d) => d.label.toLowerCase() === "mobile",
    );
    const mobileShare = share(mobile?.value ?? 0, totalRecent || analytics.totalScans);
    if (mobile && mobileShare >= 70 && (mobile.value ?? 0) >= 5) {
      recs.push({
        id: `mobile-opt-${campaign.id}`,
        category: "campaign_improvement",
        severity: "info",
        title: "Optimize destination for mobile",
        detail: `${mobileShare}% of scanners are on mobile. Ensure the destination is fast, thumb-friendly, and avoids heavy desktop layouts.`,
        campaign_id: campaign.id,
        action_label: "Edit destination",
      });
    }

    // Referrer insight
    const topRef = analytics.referrers[0];
    if (
      topRef &&
      topRef.value >= 4 &&
      topRef.label !== "Direct / unknown" &&
      share(topRef.value, totalRecent || analytics.totalScans) >= 35
    ) {
      recs.push({
        id: `referrer-${campaign.id}`,
        category: "referrers",
        severity: "info",
        title: `Traffic concentrated from ${topRef.label}`,
        detail: `${share(topRef.value, totalRecent || analytics.totalScans)}% of scans arrive via ${topRef.label}. Protect that channel and consider a dedicated UTM landing experience.`,
        campaign_id: campaign.id,
        metric: topRef.label,
      });
    }

    // Low performance / never scanned
    if (campaign.status === "live" && analytics.totalScans === 0) {
      recs.push({
        id: `low-zero-${campaign.id}`,
        category: "low_performance",
        severity: "warning",
        title: "Low-performing QR: no scans yet",
        detail:
          "This live campaign has never been scanned. Confirm print placement, run a phone test on the redirect URL, and verify the destination loads.",
        campaign_id: campaign.id,
        action_label: "Test redirect",
      });
    } else if (
      campaign.status === "live" &&
      analytics.scansThisWeek === 0 &&
      analytics.totalScans > 0
    ) {
      const daysSince = campaign.last_scanned_at
        ? Math.floor(
            (Date.now() - new Date(campaign.last_scanned_at).getTime()) /
              (1000 * 60 * 60 * 24),
          )
        : null;
      recs.push({
        id: `low-quiet-${campaign.id}`,
        category: "low_performance",
        severity: "warning",
        title: "Scan activity went quiet",
        detail:
          daysSince && daysSince >= 7
            ? `No scans this week (last activity ~${daysSince} days ago). Check whether materials were removed or the creative needs a refresh.`
            : "No scans this week despite prior activity. Revisit placement and creative fatigue.",
        campaign_id: campaign.id,
        action_label: "Investigate",
      });
    }

    const change = wowChange(analytics.scansThisWeek, analytics.scansLastWeek);
    if (change !== null && change <= -40 && analytics.scansLastWeek >= 8) {
      recs.push({
        id: `wow-drop-${campaign.id}`,
        category: "low_performance",
        severity: "warning",
        title: `Scans down ${Math.abs(change)}% week over week`,
        detail: `Volume fell from ${analytics.scansLastWeek} to ${analytics.scansThisWeek}. Compare placements, seasonality, and destination changes.`,
        campaign_id: campaign.id,
        metric: `${change}%`,
      });
    } else if (change !== null && change >= 40 && analytics.scansThisWeek >= 8) {
      recs.push({
        id: `wow-up-${campaign.id}`,
        category: "campaign_improvement",
        severity: "info",
        title: `Scans up ${change}% week over week`,
        detail:
          "Momentum is strong. Scale the winning placement or creative while documenting what changed.",
        campaign_id: campaign.id,
        metric: `+${change}%`,
      });
    }

    // Seasonal / monthly trend
    if (analytics.monthly.length >= 2) {
      const last = analytics.monthly[analytics.monthly.length - 1]!;
      const prev = analytics.monthly[analytics.monthly.length - 2]!;
      if (prev.value >= 5) {
        const monthChange = wowChange(last.value, prev.value);
        if (monthChange !== null && Math.abs(monthChange) >= 35) {
          recs.push({
            id: `seasonal-${campaign.id}`,
            category: "seasonal",
            severity: monthChange < 0 ? "warning" : "info",
            title:
              monthChange < 0
                ? `Seasonal dip in ${last.label}`
                : `Seasonal lift in ${last.label}`,
            detail: `Monthly scans moved ${monthChange > 0 ? "+" : ""}${monthChange}% vs ${prev.label} (${last.value} vs ${prev.value}). Adjust print runs and promotions to the seasonal pattern.`,
            campaign_id: campaign.id,
            metric: last.label,
          });
        }
      }
    }

    // Health
    if (campaign.health_status === "critical") {
      recs.push({
        id: `health-critical-${campaign.id}`,
        category: "health",
        severity: "critical",
        title: "Broken destination detected",
        detail:
          campaign.health_message ??
          "Scanners may hit a failing destination. Fix the URL before more print goes out.",
        campaign_id: campaign.id,
        action_label: "Update destination",
      });
    } else if (campaign.health_status === "warning") {
      recs.push({
        id: `health-warning-${campaign.id}`,
        category: "health",
        severity: "warning",
        title: "Destination health needs review",
        detail: campaign.health_message ?? "Health check reported a warning.",
        campaign_id: campaign.id,
        action_label: "Investigate",
      });
    }

    if (recs.length === 0) {
      recs.push({
        id: `stable-${campaign.id}`,
        category: "campaign_improvement",
        severity: "info",
        title: "Stable so far — keep monitoring",
        detail:
          "Not enough signal for strong recommendations yet. Collect more scans, then revisit peak hours and location mix.",
        campaign_id: campaign.id,
      });
    }

    const summaryParts = [
      `${campaign.name} has ${analytics.totalScans} total scan${analytics.totalScans === 1 ? "" : "s"} and ${analytics.uniqueScanners} unique scanner${analytics.uniqueScanners === 1 ? "" : "s"}.`,
    ];
    if (analytics.peakHour) {
      summaryParts.push(`Peak hour is ${analytics.peakHour.label}.`);
    }
    if (analytics.topCity || analytics.topCountry) {
      summaryParts.push(
        `Top location: ${analytics.topCity?.label ?? analytics.topCountry?.label}.`,
      );
    }

    return {
      summary: summaryParts.join(" "),
      recommendations: recs.slice(0, 8),
      provider: this.id,
    };
  }

  forAgency(context: AgencyRecommendationContext): SmartRecommendationResult {
    const { campaigns, analytics } = context;
    const recs: SmartRecommendation[] = [];
    const live = campaigns.filter((c) => c.status === "live" && c.type === "dynamic");

    const peakHour = analytics.hoursOfDay
      .filter((h) => h.value > 0)
      .sort((a, b) => b.value - a.value)[0];
    const peakDay = analytics.daysOfWeek
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)[0];

    if (peakHour && peakHour.value >= 5) {
      recs.push({
        id: "agency-peak-hour",
        category: "peak_hours",
        severity: "info",
        title: `Agency peak hour: ${peakHour.label}`,
        detail: `Across campaigns, most scans cluster around ${peakHour.label}. Coordinate multi-client print drops and staffing with this window.`,
        metric: peakHour.label,
      });
    }

    if (peakDay && peakDay.value >= 5) {
      recs.push({
        id: "agency-peak-day",
        category: "peak_hours",
        severity: "info",
        title: `Agency peak day: ${peakDay.label}`,
        detail: `${peakDay.label} is the strongest scan day this week. Schedule launches and in-store prompts accordingly.`,
        metric: peakDay.label,
      });
    }

    if (analytics.topCampaigns[0] && analytics.topCampaigns[0].scans > 0) {
      const top = analytics.topCampaigns[0];
      recs.push({
        id: `agency-top-${top.id}`,
        category: "campaign_improvement",
        severity: "info",
        title: `Best performer: ${top.name}`,
        detail: `${top.name} leads this week with ${top.scans} scans. Replicate its placement, creative, or offer on quieter campaigns.`,
        campaign_id: top.id,
        action_label: "Open campaign",
      });
    }

    for (const item of analytics.needsAttention.slice(0, 4)) {
      recs.push({
        id: `agency-attn-${item.id}`,
        category:
          item.severity === "critical" ? "health" : "low_performance",
        severity: item.severity,
        title: item.name,
        detail: item.reason,
        campaign_id: item.id,
        action_label: "Review",
      });
    }

    const low = analytics.lowCampaigns.filter((c) => c.scans === 0).slice(0, 3);
    for (const c of low) {
      recs.push({
        id: `agency-low-${c.id}`,
        category: "low_performance",
        severity: "warning",
        title: `Low-performing QR: ${c.name}`,
        detail: "Live this week with zero scans. Confirm distribution or pause to avoid stale client reporting.",
        campaign_id: c.id,
        action_label: "Open campaign",
      });
    }

    const change = wowChange(analytics.scansThisWeek, analytics.scansLastWeek);
    if (change !== null && Math.abs(change) >= 30 && analytics.scansLastWeek >= 10) {
      recs.push({
        id: "agency-seasonal-wow",
        category: "seasonal",
        severity: change < 0 ? "warning" : "info",
        title:
          change < 0
            ? `Portfolio scans down ${Math.abs(change)}% WoW`
            : `Portfolio scans up ${change}% WoW`,
        detail: `Agency volume moved from ${analytics.scansLastWeek} to ${analytics.scansThisWeek}. Look for seasonal demand shifts across clients.`,
        metric: `${change}%`,
      });
    }

    if (recs.length === 0) {
      recs.push({
        id: "agency-stable",
        category: "campaign_improvement",
        severity: "info",
        title: "No urgent recommendations",
        detail: `Tracking ${live.length} live dynamic campaign${live.length === 1 ? "" : "s"}. Keep health checks running as volume grows.`,
      });
    }

    return {
      summary: `This week: ${analytics.scansThisWeek} scans · ${analytics.uniquesThisWeek} uniques across ${live.length} live dynamic campaigns.`,
      recommendations: recs.slice(0, 10),
      provider: this.id,
    };
  }
}

let activeProvider: SmartRecommendationProvider =
  new RuleBasedSmartRecommendationProvider();

export function getSmartRecommendationProvider(): SmartRecommendationProvider {
  return activeProvider;
}

/** Upgrade path: swap in an LLM provider that returns the same result shape. */
export function setSmartRecommendationProvider(
  provider: SmartRecommendationProvider,
) {
  activeProvider = provider;
}

export async function generateCampaignRecommendations(
  context: CampaignRecommendationContext,
): Promise<SmartRecommendationResult> {
  return getSmartRecommendationProvider().forCampaign(context);
}

export async function generateAgencyRecommendations(
  context: AgencyRecommendationContext,
): Promise<SmartRecommendationResult> {
  return getSmartRecommendationProvider().forAgency(context);
}
