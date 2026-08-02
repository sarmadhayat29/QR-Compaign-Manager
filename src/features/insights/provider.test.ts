import { describe, expect, it } from "vitest";
import { RuleBasedInsightsProvider } from "@/features/insights/provider";
import type { Campaign } from "@/types";

function campaign(partial: Partial<Campaign> & { id: string; name: string }): Campaign {
  return {
    agency_id: "a1",
    client_id: "c1",
    folder_id: null,
    short_code: partial.id.slice(0, 8),
    type: "dynamic",
    status: "live",
    destination_url: "https://example.com",
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    utm_term: null,
    utm_content: null,
    static_content: null,
    fg_color: "#000000",
    bg_color: "#FFFFFF",
    health_status: "healthy",
    health_checked_at: null,
    health_message: null,
    total_scans: 0,
    unique_scanners: 0,
    last_scanned_at: null,
    launched_at: new Date().toISOString(),
    created_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...partial,
  };
}

describe("RuleBasedInsightsProvider", () => {
  it("flags critical destinations and never-scanned lives", async () => {
    const provider = new RuleBasedInsightsProvider();
    const result = await provider.generate({
      periodLabel: "Mar 1 – Mar 7",
      scansThisWeek: 5,
      scansLastWeek: 5,
      campaigns: [
        campaign({
          id: "broken",
          name: "Broken Poster",
          health_status: "critical",
          health_message: "404",
          total_scans: 10,
        }),
        campaign({
          id: "fresh",
          name: "Fresh Flyer",
          total_scans: 0,
        }),
      ],
    });

    expect(result.provider).toBe("rules-v1");
    expect(result.executiveSummary.length).toBeGreaterThan(20);
    expect(result.recommendations.some((r) => r.id.includes("health-critical"))).toBe(
      true,
    );
    expect(result.recommendations.some((r) => r.id.includes("never-scanned"))).toBe(
      true,
    );
  });

  it("detects large volume drops", async () => {
    const provider = new RuleBasedInsightsProvider();
    const result = await provider.generate({
      periodLabel: "This week",
      scansThisWeek: 20,
      scansLastWeek: 100,
      campaigns: [campaign({ id: "c1", name: "Stable", total_scans: 50 })],
    });
    expect(result.recommendations.some((r) => r.id === "volume-drop")).toBe(true);
  });
});
