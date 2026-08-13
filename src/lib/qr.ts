import QRCode from "qrcode";
import { getPublicAppUrl } from "@/lib/env";

export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export interface QrRenderOptions {
  fgColor?: string;
  bgColor?: string;
  width?: number;
  margin?: number;
  errorCorrectionLevel?: QrErrorCorrectionLevel;
}

const DEFAULTS = {
  fgColor: "#000000",
  bgColor: "#FFFFFF",
  width: 512,
  margin: 2,
  errorCorrectionLevel: "M" as QrErrorCorrectionLevel,
};

function resolveOptions(options?: QrRenderOptions) {
  return {
    fgColor: options?.fgColor ?? DEFAULTS.fgColor,
    bgColor: options?.bgColor ?? DEFAULTS.bgColor,
    width: options?.width ?? DEFAULTS.width,
    margin: options?.margin ?? DEFAULTS.margin,
    errorCorrectionLevel:
      options?.errorCorrectionLevel ?? DEFAULTS.errorCorrectionLevel,
  };
}

export async function generateQrDataUrl(
  content: string,
  options?: QrRenderOptions,
): Promise<string> {
  const opts = resolveOptions(options);
  return QRCode.toDataURL(content, {
    errorCorrectionLevel: opts.errorCorrectionLevel,
    margin: opts.margin,
    width: opts.width,
    color: {
      dark: opts.fgColor,
      light: opts.bgColor,
    },
  });
}

export async function generateQrSvg(
  content: string,
  options?: QrRenderOptions,
): Promise<string> {
  const opts = resolveOptions(options);
  return QRCode.toString(content, {
    type: "svg",
    errorCorrectionLevel: opts.errorCorrectionLevel,
    margin: opts.margin,
    width: opts.width,
    color: {
      dark: opts.fgColor,
      light: opts.bgColor,
    },
  });
}

export type QrKind = "static" | "dynamic";

/** Public short-code alphabet used in /r/[code]. */
export const SHORT_CODE_PATTERN = /^[a-z0-9]{4,32}$/i;

/**
 * Permanent /r/{code} URL encoded into a dynamic QR (library or campaign).
 * Changing the destination later does not change this URL or the printed QR.
 */
export function qrRedirectUrl(shortCode: string, appUrl?: string): string {
  const base =
    appUrl?.replace(/\/$/, "") ||
    getPublicAppUrl();
  return `${base}/r/${shortCode}`;
}

/**
 * Content actually drawn into the QR modules.
 * Static: the user's payload. Dynamic: the Vyru /r/{code} link (never the destination).
 */
export function encodedQrPayload(
  kind: QrKind,
  staticContent: string,
  shortCode: string | null,
  appUrl?: string,
): string {
  if (kind === "dynamic" && shortCode) {
    return qrRedirectUrl(shortCode, appUrl);
  }
  return staticContent;
}
