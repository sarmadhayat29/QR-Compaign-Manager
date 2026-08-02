import { describe, expect, it } from "vitest";
import { appendUtmParams, validateDestinationUrl } from "@/lib/url";

describe("validateDestinationUrl", () => {
  it("accepts https URLs", () => {
    expect(validateDestinationUrl("https://example.com/path")).toBe(
      "https://example.com/path",
    );
  });

  it("rejects javascript protocol", () => {
    expect(() => validateDestinationUrl("javascript:alert(1)")).toThrow(
      /http and https|protocol/i,
    );
  });

  it("rejects private hosts", () => {
    expect(() => validateDestinationUrl("http://127.0.0.1/x")).toThrow(/private/i);
    expect(() => validateDestinationUrl("http://localhost/x")).toThrow(/private/i);
    expect(() => validateDestinationUrl("http://192.168.1.1/x")).toThrow(/private/i);
  });

  it("rejects empty input", () => {
    expect(() => validateDestinationUrl("   ")).toThrow(/required/i);
  });
});

describe("appendUtmParams", () => {
  it("appends non-empty utm params", () => {
    const out = appendUtmParams("https://example.com/landing", {
      utm_source: "poster",
      utm_medium: "qr",
      utm_campaign: "spring",
      utm_term: "",
      utm_content: null,
    });
    const url = new URL(out);
    expect(url.searchParams.get("utm_source")).toBe("poster");
    expect(url.searchParams.get("utm_medium")).toBe("qr");
    expect(url.searchParams.get("utm_campaign")).toBe("spring");
    expect(url.searchParams.get("utm_term")).toBeNull();
  });
});
