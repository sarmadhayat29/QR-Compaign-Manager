import { describe, expect, it } from "vitest";
import { encodedContentForDownload, qrDestinationLabel } from "./qr-download";
import type { SavedQrCode } from "./types";
import { DEFAULT_QR_STYLE } from "@/features/generator/types";

function stub(partial: Partial<SavedQrCode>): SavedQrCode {
  return {
    id: "1",
    user_id: "u",
    label: "Menu",
    content_type: "url",
    payload: "https://example.com",
    fields: { url: "https://example.com" },
    style: DEFAULT_QR_STYLE,
    preview_data_url: null,
    is_favorite: false,
    download_count: 0,
    last_downloaded_at: null,
    last_opened_at: null,
    folder_id: null,
    tags: [],
    archived_at: null,
    qr_kind: "static",
    short_code: null,
    destination_url: null,
    is_active: true,
    total_scans: 0,
    unique_scanners: 0,
    last_scanned_at: null,
    created_at: "2026-08-01T00:00:00.000Z",
    updated_at: "2026-08-01T00:00:00.000Z",
    ...partial,
  };
}

describe("encodedContentForDownload", () => {
  it("encodes static payload directly", () => {
    expect(encodedContentForDownload(stub({ payload: "https://example.com/old" }))).toBe(
      "https://example.com/old",
    );
  });

  it("uses the Vyru redirect URL for dynamic QRs, not the destination", () => {
    const encoded = encodedContentForDownload(
      stub({
        qr_kind: "dynamic",
        short_code: "abc12345",
        payload: "https://vyru.test/r/abc12345",
        destination_url: "https://example.com/new",
      }),
    );
    expect(encoded).toContain("/r/abc12345");
    expect(encoded).not.toContain("example.com");
  });

  it("refuses a dynamic QR that has no redirect identity", () => {
    expect(
      encodedContentForDownload(
        stub({
          qr_kind: "dynamic",
          short_code: null,
          payload: "https://example.com",
          destination_url: "https://example.com",
        }),
      ),
    ).toBeNull();
  });
});

describe("qrDestinationLabel", () => {
  it("shows destination for dynamic and payload for static", () => {
    expect(
      qrDestinationLabel(
        stub({
          qr_kind: "dynamic",
          destination_url: "https://example.com/new",
          payload: "https://app/r/abc",
        }),
      ),
    ).toBe("https://example.com/new");
    expect(qrDestinationLabel(stub({ payload: "WIFI:T:WPA;" }))).toBe("WIFI:T:WPA;");
  });
});
