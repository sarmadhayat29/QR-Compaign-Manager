import { describe, expect, it } from "vitest";
import { runRuleEngine } from "./rule-engine";

describe("runRuleEngine", () => {
  it("recommends menu, whatsapp, and google review for a restaurant path", () => {
    const recs = runRuleEngine({
      business: "restaurant",
      action: "order_or_buy",
      goal: "more_sales",
      location: "yes",
      reviews: "yes",
      whatsapp: "yes",
    });

    const ids = recs.map((r) => r.id);
    expect(ids).toContain("menu");
    expect(ids).toContain("whatsapp");
    expect(ids).toContain("google_review");
    expect(recs).toHaveLength(3);
    for (const rec of recs) {
      expect(rec.why.length).toBeGreaterThan(10);
      expect(rec.title.length).toBeGreaterThan(0);
    }
  });

  it("prioritizes wifi when the user wants guests to join Wi‑Fi", () => {
    const recs = runRuleEngine({
      business: "cafe",
      action: "join_wifi",
      goal: "convenience",
      location: "yes",
      reviews: "no",
      whatsapp: "no",
    });
    expect(recs[0]?.id).toBe("wifi");
  });

  it("returns at least one recommendation for empty answers", () => {
    const recs = runRuleEngine({});
    expect(recs.length).toBeGreaterThanOrEqual(1);
  });
});
