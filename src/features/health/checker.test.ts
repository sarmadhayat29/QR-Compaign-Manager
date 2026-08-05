import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkDestinationUrl,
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

describe("checkDestinationUrl SSRF guards", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rejects private initial hosts without fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkDestinationUrl("http://169.254.169.254/latest/meta-data");
    expect(result.status).toBe("critical");
    expect(result.message).toMatch(/private/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not follow redirects into private/metadata hosts", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 302,
      headers: {
        get: (name: string) =>
          name.toLowerCase() === "location"
            ? "http://169.254.169.254/latest/meta-data"
            : null,
      },
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkDestinationUrl("https://example.com/open-redirect");
    expect(result.status).toBe("critical");
    expect(result.message).toMatch(/private|local/i);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("re-validates relative redirect hops against the current origin", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 301,
        headers: {
          get: (name: string) =>
            name.toLowerCase() === "location" ? "/internal" : null,
        },
      })
      .mockResolvedValueOnce({
        status: 200,
        headers: { get: () => null },
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkDestinationUrl("https://example.com/start");
    expect(result.status).toBe("healthy");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe(
      "https://example.com/internal",
    );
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
