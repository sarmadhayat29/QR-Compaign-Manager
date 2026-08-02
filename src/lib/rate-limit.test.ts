import { describe, expect, it, beforeEach } from "vitest";
import { __resetRateLimitForTests, rateLimit } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    __resetRateLimitForTests();
  });

  it("allows requests under the limit", () => {
    const a = rateLimit("k", 2, 60_000);
    const b = rateLimit("k", 2, 60_000);
    expect(a.allowed).toBe(true);
    expect(b.allowed).toBe(true);
  });

  it("blocks after limit", () => {
    rateLimit("k2", 1, 60_000);
    const blocked = rateLimit("k2", 1, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});
