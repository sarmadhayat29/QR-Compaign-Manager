import { describe, expect, it } from "vitest";
import { randomShortCode, slugify } from "@/lib/slug";

describe("slugify", () => {
  it("normalizes names", () => {
    expect(slugify("  Acme Coffee! ")).toBe("acme-coffee");
  });

  it("truncates long input", () => {
    expect(slugify("a".repeat(100)).length).toBeLessThanOrEqual(48);
  });
});

describe("randomShortCode", () => {
  it("returns expected length alphanumeric", () => {
    const code = randomShortCode(8);
    expect(code).toMatch(/^[a-z0-9]{8}$/);
  });
});
