import { describe, expect, it } from "vitest";
import { encodedQrPayload, SHORT_CODE_PATTERN } from "@/lib/qr";

describe("encodedQrPayload", () => {
  it("encodes the raw payload for static QRs", () => {
    expect(
      encodedQrPayload("static", "https://example.com/old", "abc12345"),
    ).toBe("https://example.com/old");
  });

  it("encodes the Vyru redirect URL for dynamic QRs, not the destination", () => {
    const encoded = encodedQrPayload(
      "dynamic",
      "https://example.com/old",
      "abc12345",
      "https://vyru.app",
    );
    expect(encoded).toBe("https://vyru.app/r/abc12345");
    expect(encoded).not.toContain("example.com");
  });

  it("falls back to static payload when a dynamic QR has no short code yet", () => {
    expect(encodedQrPayload("dynamic", "https://example.com", null)).toBe(
      "https://example.com",
    );
  });
});

describe("SHORT_CODE_PATTERN", () => {
  it("accepts typical short codes", () => {
    expect(SHORT_CODE_PATTERN.test("abc12345")).toBe(true);
    expect(SHORT_CODE_PATTERN.test("Z9")).toBe(false);
    expect(SHORT_CODE_PATTERN.test("../etc")).toBe(false);
    expect(SHORT_CODE_PATTERN.test("abc_def")).toBe(false);
  });
});
