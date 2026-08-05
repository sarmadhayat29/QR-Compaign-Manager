import { afterEach, describe, expect, it } from "vitest";
import type { Campaign } from "@/types";
import type { AgencyAnalytics, CampaignAnalytics } from "./queries";
import {
  RuleBasedSmartRecommendationProvider,
  generateCampaignRecommendations,
  getSmartRecommendationProvider,
  setSmartRecommendationProvider,
  type SmartRecommendationProvider,
} from "./recommendations";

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
    total_scans: 20,
    unique_scanners: 12,
    last_scanned_at: new Date().toISOString(),
    launched_at: new Date().toISOString(),
    created_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...partial,
  };
}

function emptyHours(): CampaignAnalytics["hoursOfDay"] {
  return Array.from({ length: 24 }, (_, hour) => ({
    label: `${String(hour).padStart(2, "0")}:00`,
    value: 0,
  }));
}

function emptyDays(): CampaignAnalytics["daysOfWeek"] {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => ({
    label,
    value: 0,
  }));
}

function baseAnalytics(
  overrides: Partial<CampaignAnalytics> = {},
): CampaignAnalytics {
  const hoursOfDay = emptyHours();
  hoursOfDay[14] = { label: "14:00", value: 10 };
  hoursOfDay[15] = { label: "15:00", value: 4 };
  const daysOfWeek = emptyDays();
  daysOfWeek[2] = { label: "Tue", value: 12 };

  return {
    totalScans: 40,
    uniqueScanners: 22,
    scansThisWeek: 18,
    scansLastWeek: 16,
    scansPrevPeriod: 10,
    daily: [],
    devices: [{ label: "mobile", value: 30 }],
    browsers: [{ label: "Safari", value: 12 }],
    operatingSystems: [{ label: "iOS", value: 14 }],
    countries: [{ label: "United States", value: 20 }],
    cities: [{ label: "Austin", value: 8 }],
    referrers: [{ label: "Direct / unknown", value: 10 }],
    hoursOfDay,
    daysOfWeek,
    monthly: [
      { label: "2026-01", value: 10 },
      { label: "2026-02", value: 12 },
    ],
    peakHour: { label: "14:00", value: 10 },
    peakDay: { label: "Tue", value: 12 },
    topCountry: { label: "United States", value: 20 },
    topCity: { label: "Austin", value: 8 },
    recentScans: [],
    ...overrides,
  };
}

describe("RuleBasedSmartRecommendationProvider", () => {
  afterEach(() => {
    setSmartRecommendationProvider(new RuleBasedSmartRecommendationProvider());
  });

  it("recommends peak hours and strongest day when volume is meaningful", async () => {
    const provider = new RuleBasedSmartRecommendationProvider();
    const result = provider.forCampaign({
      campaign: campaign({ id: "peak1", name: "Lunch Special" }),
      analytics: baseAnalytics(),
    });

    expect(result.provider).toBe("rules");
    expect(result.recommendations.some((r) => r.id.startsWith("peak-hour-"))).toBe(
      true,
    );
    expect(result.recommendations.some((r) => r.id.startsWith("peak-day-"))).toBe(
      true,
    );
    expect(
      result.recommendations.find((r) => r.id.startsWith("peak-hour-"))?.category,
    ).toBe("peak_hours");
  });

  it("flags low-performing live QRs with zero scans", async () => {
    const provider = new RuleBasedSmartRecommendationProvider();
    const result = provider.forCampaign({
      campaign: campaign({
        id: "quiet1",
        name: "Shelf Talker",
        total_scans: 0,
        unique_scanners: 0,
        last_scanned_at: null,
      }),
      analytics: baseAnalytics({
        totalScans: 0,
        uniqueScanners: 0,
        scansThisWeek: 0,
        scansLastWeek: 0,
        peakHour: null,
        peakDay: null,
        topCity: null,
        topCountry: null,
        hoursOfDay: emptyHours(),
        daysOfWeek: emptyDays(),
        cities: [],
        countries: [],
        devices: [],
      }),
    });

    const low = result.recommendations.find((r) => r.id.startsWith("low-zero-"));
    expect(low).toBeTruthy();
    expect(low?.category).toBe("low_performance");
    expect(low?.severity).toBe("warning");
  });

  it("surfaces best-performing city location guidance", async () => {
    const provider = new RuleBasedSmartRecommendationProvider();
    const result = provider.forCampaign({
      campaign: campaign({ id: "loc1", name: "City Pop-up" }),
      analytics: baseAnalytics({
        topCity: { label: "Austin", value: 9 },
        cities: [{ label: "Austin", value: 9 }],
      }),
    });

    const loc = result.recommendations.find((r) => r.id.startsWith("top-city-"));
    expect(loc).toBeTruthy();
    expect(loc?.category).toBe("locations");
    expect(loc?.title).toContain("Austin");
  });

  it("allows swapping the active provider for LLM upgrade path", async () => {
    const stub: SmartRecommendationProvider = {
      id: "llm",
      forCampaign: () => ({
        summary: "llm summary",
        recommendations: [
          {
            id: "llm-1",
            category: "campaign_improvement",
            severity: "info",
            title: "From LLM",
            detail: "Generated by stub provider",
          },
        ],
        provider: "llm",
      }),
      forAgency: () => ({
        summary: "agency llm",
        recommendations: [],
        provider: "llm",
      }),
    };

    setSmartRecommendationProvider(stub);
    expect(getSmartRecommendationProvider().id).toBe("llm");

    const result = await generateCampaignRecommendations({
      campaign: campaign({ id: "swap1", name: "Swap Test" }),
      analytics: baseAnalytics(),
    });
    expect(result.provider).toBe("llm");
    expect(result.recommendations[0]?.title).toBe("From LLM");
  });

  it("agency rules flag peak hours and zero-scan live campaigns", () => {
    const provider = new RuleBasedSmartRecommendationProvider();
    const hours = emptyHours();
    hours[10] = { label: "10:00", value: 12 };
    const days = emptyDays();
    days[5] = { label: "Fri", value: 15 };

    const analytics: AgencyAnalytics = {
      scansThisWeek: 40,
      scansLastWeek: 30,
      uniquesThisWeek: 22,
      daily: [],
      devices: [],
      countries: [],
      browsers: [],
      hoursOfDay: hours,
      daysOfWeek: days,
      topCampaigns: [
        {
          id: "top",
          name: "Winner",
          scans: 20,
          uniques: 10,
          health_status: "healthy",
          status: "live",
        },
      ],
      lowCampaigns: [
        {
          id: "low",
          name: "Quiet Poster",
          scans: 0,
          uniques: 0,
          health_status: "healthy",
          status: "live",
        },
      ],
      needsAttention: [],
    };

    const result = provider.forAgency({
      campaigns: [
        campaign({ id: "top", name: "Winner" }),
        campaign({ id: "low", name: "Quiet Poster", total_scans: 0 }),
      ],
      analytics,
    });

    expect(result.recommendations.some((r) => r.id === "agency-peak-hour")).toBe(
      true,
    );
    expect(result.recommendations.some((r) => r.id === "agency-low-low")).toBe(
      true,
    );
  });
});
