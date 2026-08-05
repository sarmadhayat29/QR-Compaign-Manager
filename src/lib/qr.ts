import QRCode from "qrcode";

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

/** Campaign Manager helper — used by dynamic short-link QR codes. */
export function campaignRedirectUrl(shortCode: string, appUrl?: string): string {
  const base =
    appUrl?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  return `${base}/r/${shortCode}`;
}
