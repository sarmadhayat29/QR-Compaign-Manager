import QRCode from "qrcode";

export async function generateQrDataUrl(
  content: string,
  options?: { fgColor?: string; bgColor?: string; width?: number },
): Promise<string> {
  return QRCode.toDataURL(content, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: options?.width ?? 512,
    color: {
      dark: options?.fgColor ?? "#000000",
      light: options?.bgColor ?? "#FFFFFF",
    },
  });
}

export async function generateQrSvg(
  content: string,
  options?: { fgColor?: string; bgColor?: string; width?: number },
): Promise<string> {
  return QRCode.toString(content, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: options?.width ?? 512,
    color: {
      dark: options?.fgColor ?? "#000000",
      light: options?.bgColor ?? "#FFFFFF",
    },
  });
}

export function campaignRedirectUrl(shortCode: string, appUrl?: string): string {
  const base =
    appUrl?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  return `${base}/r/${shortCode}`;
}
