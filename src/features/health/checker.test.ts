import { describe, expect, it } from "vitest";
import {
  evaluateCampaignRules,
  mergeHealth,
  type HealthCheckResult,
} from "@/features/health/checker";
import type { Campaign } from "@/types";

const baseCampaign: Campaign = {
  id: "c1",
  agency_id: "a1",
  client_id: "cl1",
  folder_id: null,
  name: "Test",
  short_code: "abc12345",
  type: "dynamic",
  status: "live",
  destination_url: "https://example.com",
  utm_source: null,
  utm_medium: null,
  utm_campaign: null,
  utm_term: null,
  utm_content: null,
  static_content: null,
  fg_color: "#000",
  bg_color: "#fff",
  health_status: "unknown",
  health_checked_at: null,
  health_message: null,
  total_scans: 0,
  unique_scanners: 0,
  last_scanned_at: null,
  launched_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
  created_by: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("evaluateCampaignRules", () => {
  it("warns on zero scans after launch", () => {
    const result = evaluateCampaignRules(baseCampaign, {
      scansThisWeek: 0,
      scansLastWeek: 0,
    });
    expect(result?.status).toBe("warning");
    expect(result?.message).toMatch(/zero scans/i);
  });

  it("warns on expired status", () => {
    const result = evaluateCampaignRules(
      { ...baseCampaign, status: "expired", total_scans: 5 },
      { scansThisWeek: 1, scansLastWeek: 1 },
    );
    expect(result?.message).toMatch(/expired/i);
  });
});

describe("mergeHealth", () => {
  it("prefers critical destination over warning rules", () => {
    const destination: HealthCheckResult = {
      status: "critical",
      httpStatus: 404,
      message: "404",
    };
    const rules: HealthCheckResult = {
      status: "warning",
      httpStatus: null,
      message: "volume drop",
    };
    expect(mergeHealth(destination, rules).status).toBe("critical");
  });

  it("surfaces warning rules when destination is healthy", () => {
    const destination: HealthCheckResult = {
      status: "healthy",
      httpStatus: 200,
      message: "OK",
    };
    const rules: HealthCheckResult = {
      status: "warning",
      httpStatus: null,
      message: "inactive",
    };
    expect(mergeHealth(destination, rules).status).toBe("warning");
  });
});
