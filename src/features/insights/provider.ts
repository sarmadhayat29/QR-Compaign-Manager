import type { Campaign, InsightRecommendation } from "@/types";

/**
 * InsightsProvider — pluggable interface for future LLM providers.
 * MVP uses RuleBasedInsightsProvider only (zero API cost).
 */
export interface InsightsContext {
  campaigns: Campaign[];
  scansThisWeek: number;
  scansLastWeek: number;
  periodLabel: string;
}

export interface InsightsResult {
  executiveSummary: string;
  recommendations: InsightRecommendation[];
  provider: string;
}

export interface InsightsProvider {
  readonly id: string;
  generate(context: InsightsContext): Promise<InsightsResult>;
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export class RuleBasedInsightsProvider implements InsightsProvider {
  readonly id = "rules-v1";

  async generate(context: InsightsContext): Promise<InsightsResult> {
    const { campaigns, scansThisWeek, scansLastWeek, periodLabel } = context;
    const live = campaigns.filter((c) => c.status === "live");
    const critical = campaigns.filter((c) => c.health_status === "critical");
    const warning = campaigns.filter((c) => c.health_status === "warning");
    const neverScanned = live.filter((c) => c.total_scans === 0);
    const sorted = [...campaigns].sort((a, b) => b.total_scans - a.total_scans);
    const top = sorted[0];
    const bottom = sorted.filter((c) => c.status === "live").at(-1);
    const change = pctChange(scansThisWeek, scansLastWeek);

    const recommendations: InsightRecommendation[] = [];

    for (const c of critical) {
      recommendations.push({
        id: `health-critical-${c.id}`,
        severity: "critical",
        title: `Fix broken destination: ${c.name}`,
        detail:
          c.health_message ??
          "This campaign’s destination is failing. Clients may be scanning a dead link.",
        campaign_id: c.id,
        action_label: "Update destination",
      });
    }

    for (const c of warning) {
      recommendations.push({
        id: `health-warning-${c.id}`,
        severity: "warning",
        title: `Review campaign health: ${c.name}`,
        detail: c.health_message ?? "This campaign needs attention.",
        campaign_id: c.id,
        action_label: "Investigate",
      });
    }

    for (const c of neverScanned) {
      recommendations.push({
        id: `never-scanned-${c.id}`,
        severity: "warning",
        title: `No scans yet: ${c.name}`,
        detail:
          "This live campaign has never been scanned. Confirm the QR was printed and placed correctly, or run a test scan.",
        campaign_id: c.id,
        action_label: "Test scan",
      });
    }

    if (change !== null && change <= -40 && scansLastWeek >= 10) {
      recommendations.push({
        id: "volume-drop",
        severity: "warning",
        title: `Scan volume down ${Math.abs(change)}% week over week`,
        detail: `Scans fell from ${scansLastWeek} to ${scansThisWeek}. Check placements, creative fatigue, or paused destinations.`,
        action_label: "Compare campaigns",
      });
    }

    if (top && bottom && top.id !== bottom.id && top.total_scans >= 3 * Math.max(bottom.total_scans, 1)) {
      recommendations.push({
        id: `shift-budget-${top.id}`,
        severity: "info",
        title: `Shift focus to ${top.name}`,
        detail: `${top.name} is performing ~${Math.round(top.total_scans / Math.max(bottom.total_scans, 1))}× better than ${bottom.name}. Consider reallocating print budget or placements.`,
        campaign_id: top.id,
        action_label: "View campaign",
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        id: "all-clear",
        severity: "info",
        title: "No urgent issues detected",
        detail:
          "Campaigns look stable for this period. Keep monitoring health checks and week-over-week trends.",
      });
    }

    const summaryParts: string[] = [];
    summaryParts.push(`Performance overview for ${periodLabel}.`);
    summaryParts.push(
      `You have ${live.length} live campaign${live.length === 1 ? "" : "s"} across the selected scope.`,
    );

    if (change === null && scansLastWeek === 0) {
      summaryParts.push(
        scansThisWeek > 0
          ? `This period recorded ${scansThisWeek} successful scan${scansThisWeek === 1 ? "" : "s"} (no prior-period baseline yet).`
          : "No scan activity recorded in this period yet.",
      );
    } else if (change !== null) {
      const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
      summaryParts.push(
        `Total scans are ${direction}${change !== 0 ? ` ${Math.abs(change)}%` : ""} week over week (${scansThisWeek} vs ${scansLastWeek}).`,
      );
    }

    if (top && top.total_scans > 0) {
      summaryParts.push(
        `Top performer: ${top.name} with ${top.total_scans} total scan${top.total_scans === 1 ? "" : "s"} and ${top.unique_scanners} unique scanner${top.unique_scanners === 1 ? "" : "s"}.`,
      );
    }

    if (critical.length > 0) {
      summaryParts.push(
        `${critical.length} campaign${critical.length === 1 ? "" : "s"} flagged critical — fix destinations before the next client update.`,
      );
    } else if (warning.length > 0) {
      summaryParts.push(
        `${warning.length} campaign${warning.length === 1 ? "" : "s"} need review.`,
      );
    } else {
      summaryParts.push("No critical health issues detected.");
    }

    return {
      executiveSummary: summaryParts.join(" "),
      recommendations: recommendations.slice(0, 8),
      provider: this.id,
    };
  }
}

let activeProvider: InsightsProvider = new RuleBasedInsightsProvider();

export function getInsightsProvider(): InsightsProvider {
  return activeProvider;
}

/** Swap in an LLM provider later without changing call sites. */
export function setInsightsProvider(provider: InsightsProvider) {
  activeProvider = provider;
}
