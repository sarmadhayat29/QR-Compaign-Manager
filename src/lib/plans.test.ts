import { describe, expect, it } from "vitest";
import { assertWithinLimit, getPlanLimits } from "@/lib/plans";

describe("getPlanLimits", () => {
  it("returns free tier caps", () => {
    const limits = getPlanLimits("free");
    expect(limits.clients).toBe(1);
    expect(limits.campaigns).toBe(5);
    expect(limits.aiSummariesPerMonth).toBe(3);
  });
});

describe("assertWithinLimit", () => {
  it("throws when at capacity", () => {
    expect(() => assertWithinLimit("free", "clients", 1)).toThrow(/limit/i);
  });

  it("allows under capacity", () => {
    expect(() => assertWithinLimit("free", "clients", 0)).not.toThrow();
  });
});
