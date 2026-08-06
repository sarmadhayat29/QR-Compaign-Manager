import { describe, expect, it } from "vitest";
import {
  appendUtmParams,
  isBlockedHost,
  validateDestinationUrl,
} from "@/lib/url";

describe("isBlockedHost", () => {
  it("blocks loopback, private, and metadata ranges", () => {
    expect(isBlockedHost("localhost")).toBe(true);
    expect(isBlockedHost("127.0.0.1")).toBe(true);
    expect(isBlockedHost("10.0.0.8")).toBe(true);
    expect(isBlockedHost("192.168.1.1")).toBe(true);
    expect(isBlockedHost("172.16.0.1")).toBe(true);
    expect(isBlockedHost("169.254.169.254")).toBe(true);
    expect(isBlockedHost("metadata.google.internal")).toBe(true);
    expect(isBlockedHost("[::1]")).toBe(true);
    expect(isBlockedHost("::1")).toBe(true);
    expect(isBlockedHost("fd12::1")).toBe(true);
    expect(isBlockedHost("fe80::1")).toBe(true);
  });

  it("blocks decimal and hex encodings of private IPv4", () => {
    expect(isBlockedHost("2130706433")).toBe(true); // 127.0.0.1
    expect(isBlockedHost("0x7f000001")).toBe(true);
    expect(isBlockedHost("3232235777")).toBe(true); // 192.168.1.1
  });

  it("blocks IPv4-mapped IPv6 loopback and private addresses", () => {
    expect(isBlockedHost("::ffff:127.0.0.1")).toBe(true);
    expect(isBlockedHost("[::ffff:192.168.1.1]")).toBe(true);
    expect(isBlockedHost("::ffff:10.0.0.1")).toBe(true);
  });

  it("allows public hosts", () => {
    expect(isBlockedHost("example.com")).toBe(false);
    expect(isBlockedHost("8.8.8.8")).toBe(false);
    expect(isBlockedHost("::ffff:8.8.8.8")).toBe(false);
  });
});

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
    expect(() =>
      validateDestinationUrl("http://169.254.169.254/latest/meta-data"),
    ).toThrow(/private/i);
    expect(() => validateDestinationUrl("http://2130706433/")).toThrow(/private/i);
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
