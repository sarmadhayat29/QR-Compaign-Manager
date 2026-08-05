import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QR_HISTORY_KEY,
  QR_HISTORY_LIMIT,
  clearQrHistory,
  historyLabel,
  loadQrHistory,
  pushQrHistory,
} from "./history";
import { DEFAULT_QR_STYLE, emptyFieldsFor } from "./types";

describe("historyLabel", () => {
  it("formats type and truncated content", () => {
    expect(historyLabel("url", "https://example.com")).toBe(
      "URL · https://example.com",
    );
    const long = "a".repeat(60);
    expect(historyLabel("text", long)).toMatch(/^TEXT · a{45}…$/);
  });

  it("handles empty content", () => {
    expect(historyLabel("wifi", "   ")).toBe("WIFI · empty");
  });
});

describe("qr history storage", () => {
  afterEach(() => {
    clearQrHistory();
    vi.unstubAllGlobals();
  });

  it("dedupes by label and respects limit", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });

    for (let i = 0; i < QR_HISTORY_LIMIT + 3; i++) {
      pushQrHistory({
        type: "url",
        fields: emptyFieldsFor("url"),
        style: DEFAULT_QR_STYLE,
        label: `URL · https://example.com/${i}`,
      });
    }

    // Same label replaces prior entry and stays at front
    pushQrHistory({
      type: "url",
      fields: emptyFieldsFor("url"),
      style: DEFAULT_QR_STYLE,
      label: `URL · https://example.com/0`,
    });

    const list = loadQrHistory();
    expect(list).toHaveLength(QR_HISTORY_LIMIT);
    expect(list[0]?.label).toBe("URL · https://example.com/0");
    expect(store.has(QR_HISTORY_KEY)).toBe(true);

    clearQrHistory();
    expect(loadQrHistory()).toEqual([]);
  });
});
