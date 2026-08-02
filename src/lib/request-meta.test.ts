import { describe, expect, it } from "vitest";
import { detectDevice, visitorHash } from "@/lib/request-meta";

describe("detectDevice", () => {
  it("detects mobile safari-ish UA", () => {
    const result = detectDevice(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    );
    expect(result.device_type).toBe("mobile");
    expect(result.os).toBe("iOS");
    expect(result.browser).toBe("Safari");
  });

  it("detects desktop chrome", () => {
    const result = detectDevice(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    );
    expect(result.device_type).toBe("desktop");
    expect(result.os).toBe("Windows");
    expect(result.browser).toBe("Chrome");
  });
});

describe("visitorHash", () => {
  it("is stable for same inputs", () => {
    const a = visitorHash("1.2.3.4", "ua", "camp-1");
    const b = visitorHash("1.2.3.4", "ua", "camp-1");
    expect(a).toBe(b);
    expect(a).toHaveLength(32);
  });

  it("changes with campaign", () => {
    const a = visitorHash("1.2.3.4", "ua", "camp-1");
    const b = visitorHash("1.2.3.4", "ua", "camp-2");
    expect(a).not.toBe(b);
  });
});
