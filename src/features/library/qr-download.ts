import { composeQrPng } from "@/features/generator/compose";
import { downloadDataUrl } from "@/features/generator/download";
import { qrRedirectUrl } from "@/lib/qr";
import type { SavedQrCode } from "./types";

/** Content actually encoded in a saved QR image. Dynamic codes must use /r/{code}. */
export function encodedContentForDownload(item: SavedQrCode): string | null {
  if (item.qr_kind === "dynamic") {
    if (item.short_code) return qrRedirectUrl(item.short_code);
    if (/\/r\/[a-z0-9]{4,32}/i.test(item.payload)) return item.payload;
    return null;
  }
  return item.payload.trim() ? item.payload : null;
}

export function qrDestinationLabel(item: SavedQrCode): string {
  if (item.qr_kind === "dynamic") {
    return item.destination_url?.trim() || "No destination set";
  }
  return item.payload.trim() || "No content";
}

export function formatQrCreatedDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export async function downloadSavedQrPng(item: SavedQrCode): Promise<void> {
  const content = encodedContentForDownload(item);
  if (!content) {
    throw new Error(
      item.qr_kind === "dynamic"
        ? "This dynamic QR is missing its Vyru redirect link."
        : "This QR has no content to download.",
    );
  }
  const dataUrl = await composeQrPng(content, item.style);
  downloadDataUrl(
    dataUrl,
    `${item.label.replace(/[^\w\-]+/g, "-").toLowerCase() || "qr"}.png`,
  );
}
