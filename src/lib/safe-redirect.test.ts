import { describe, expect, it } from "vitest";
import { sanitizeNextPath } from "@/lib/safe-redirect";

describe("sanitizeNextPath", () => {
  it("allows same-origin relative paths", () => {
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("/invite/abc?x=1")).toBe("/invite/abc?x=1");
    expect(sanitizeNextPath("/settings/team#members")).toBe(
      "/settings/team#members",
    );
  });

  it("allows query values that contain external URLs (still same-origin)", () => {
    expect(sanitizeNextPath("/settings?next=https://example.com")).toBe(
      "/settings?next=https://example.com",
    );
  });

  it("falls back for missing or empty values", () => {
    expect(sanitizeNextPath(null)).toBe("/dashboard");
    expect(sanitizeNextPath(undefined)).toBe("/dashboard");
    expect(sanitizeNextPath("")).toBe("/dashboard");
    expect(sanitizeNextPath("   ")).toBe("/dashboard");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(sanitizeNextPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("http://evil.com/phish")).toBe("/dashboard");
  });

  it("rejects backslash and encoded open-redirect tricks", () => {
    expect(sanitizeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("/%2F%2Fevil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("/%5Cevil.com")).toBe("/dashboard");
  });

  it("honors a custom fallback", () => {
    expect(sanitizeNextPath("//evil.com", "/")).toBe("/");
  });
});
