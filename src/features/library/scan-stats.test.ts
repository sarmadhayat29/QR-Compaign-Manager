import { describe, expect, it } from "vitest";
import {
  assembleQrScanStats,
  buildDailySeries,
  parseAnalyticsRange,
  rangeStartIso,
  referrerHost,
  tallyKnown,
  tallyPresent,
  uniqueHashCount,
} from "./scan-stats";
import type { QrScanRow } from "./types";

describe("parseAnalyticsRange", () => {
  it("accepts supported ranges and defaults to 30", () => {
    expect(parseAnalyticsRange("7")).toBe("7");
    expect(parseAnalyticsRange("all")).toBe("all");
    expect(parseAnalyticsRange("nope")).toBe("30");
    expect(parseAnalyticsRange(undefined)).toBe("30");
  });
});

describe("rangeStartIso", () => {
  it("returns a start of day for bounded ranges", () => {
    const now = new Date("2026-08-13T15:00:00.000Z");
    const start = rangeStartIso("7", now);
    expect(start).toBeTruthy();
    expect(start!.startsWith("2026-08-07")).toBe(true);
    expect(rangeStartIso("all", now)).toBeNull();
  });
});

describe("buildDailySeries", () => {
  it("fills zeros and counts scans/uniques per day without double-counting hashes", () => {
    const now = new Date("2026-08-13T12:00:00.000Z");
    const rows = [
      { scanned_at: "2026-08-13T08:00:00.000Z", visitor_hash: "aaa" },
      { scanned_at: "2026-08-13T09:00:00.000Z", visitor_hash: "aaa" },
      { scanned_at: "2026-08-12T09:00:00.000Z", visitor_hash: "bbb" },
    ];
    const series = buildDailySeries(rows, "7", "2026-08-12T09:00:00.000Z", now);
    expect(series).toHaveLength(7);
    const today = series.find((p) => p.date === "2026-08-13");
    const yesterday = series.find((p) => p.date === "2026-08-12");
    expect(today).toEqual({ date: "2026-08-13", scans: 2, uniques: 1 });
    expect(yesterday).toEqual({ date: "2026-08-12", scans: 1, uniques: 1 });
    expect(series.filter((p) => p.scans === 0).length).toBe(5);
  });
});

describe("tallyKnown", () => {
  it("omits missing location instead of fabricating Unknown", () => {
    expect(tallyKnown([null, "", "US", "US", "DE"])).toEqual([
      { label: "US", value: 2 },
      { label: "DE", value: 1 },
    ]);
    expect(tallyKnown([null, undefined, ""])).toEqual([]);
  });
});

describe("tallyPresent", () => {
  it("keeps parsed device labels from real user agents", () => {
    expect(tallyPresent(["mobile", "mobile", "desktop"])).toEqual([
      { label: "mobile", value: 2 },
      { label: "desktop", value: 1 },
    ]);
  });
});

describe("referrerHost", () => {
  it("uses hostname when the referrer is a URL", () => {
    expect(referrerHost("https://www.google.com/search?q=vyru")).toBe("google.com");
    expect(referrerHost(null)).toBeNull();
    expect(referrerHost("")).toBeNull();
  });
});

describe("assembleQrScanStats", () => {
  it("builds summary from all-time counts, not from hardcoded zeros", () => {
    const rows: QrScanRow[] = [
      {
        id: "1",
        scanned_at: "2026-08-13T10:00:00.000Z",
        visitor_hash: "aaa",
        country: "US",
        region: "CA",
        city: "Los Angeles",
        device_type: "mobile",
        os: "iOS",
        browser: "Safari",
        referrer: "https://instagram.com/",
      },
    ];
    const stats = assembleQrScanStats({
      range: "30",
      isActive: true,
      allTimeScans: 4,
      allTimeUniques: 2,
      firstScannedAt: "2026-08-01T00:00:00.000Z",
      lastScannedAt: "2026-08-13T10:00:00.000Z",
      rangeRows: rows,
      recent: [],
      rangeTruncated: false,
    });
    expect(stats.totalScans).toBe(4);
    expect(stats.uniqueScanners).toBe(2);
    expect(stats.rangeScans).toBe(1);
    expect(stats.countries[0]).toEqual({ label: "US", value: 1 });
    expect(stats.referrers[0]?.label).toBe("instagram.com");
    expect(uniqueHashCount(["aaa", "aaa", "bbb"])).toBe(2);
  });
});
