import type { QrStyleOptions } from "./types";
import {
  renderDesignedQrPng,
  renderDesignedQrSvg,
} from "./design-render";

export interface LogoOverlay {
  /** data URL or blob URL of the logo image */
  dataUrl: string;
  /** fraction of QR width occupied by logo (0.12–0.28) */
  scale?: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image for QR compose."));
    img.src = src;
  });
}

async function overlayLogo(
  qrDataUrl: string,
  style: QrStyleOptions,
  logo: LogoOverlay,
): Promise<string> {
  if (typeof document === "undefined") return qrDataUrl;

  const size = style.size;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return qrDataUrl;

  const qrImage = await loadImage(qrDataUrl);
  ctx.drawImage(qrImage, 0, 0, size, size);

  const logoImage = await loadImage(logo.dataUrl);
  const scale = Math.min(0.28, Math.max(0.12, logo.scale ?? 0.2));
  const logoSize = Math.round(size * scale);
  const pad = Math.round(logoSize * 0.12);
  const box = logoSize + pad * 2;
  const x = (size - box) / 2;
  const y = (size - box) / 2;

  ctx.fillStyle = style.bgColor ?? "#FFFFFF";
  const radius = Math.min(box * 0.18, 10);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + box, y, x + box, y + box, radius);
  ctx.arcTo(x + box, y + box, x, y + box, radius);
  ctx.arcTo(x, y + box, x, y, radius);
  ctx.arcTo(x, y, x + box, y, radius);
  ctx.closePath();
  ctx.fill();
  ctx.drawImage(logoImage, x + pad, y + pad, logoSize, logoSize);

  return canvas.toDataURL("image/png");
}

/**
 * Compose a designed QR PNG (modules/eyes/frames/gradients) with optional logo.
 * Encoding still uses `qrcode` via the designer matrix; only presentation is custom.
 */
export async function composeQrPng(
  content: string,
  style: QrStyleOptions,
  logo?: LogoOverlay | null,
): Promise<string> {
  const qrDataUrl = await renderDesignedQrPng(content, style);
  if (!logo?.dataUrl) return qrDataUrl;
  return overlayLogo(qrDataUrl, style, logo);
}

/**
 * SVG export embeds the designed raster for full style fidelity.
 */
export async function composeQrSvg(
  content: string,
  style: QrStyleOptions,
  logo?: LogoOverlay | null,
): Promise<string> {
  if (!logo?.dataUrl) {
    return renderDesignedQrSvg(content, style);
  }
  const png = await composeQrPng(content, style, logo);
  const size = style.size;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="QR code"><image href="${png}" width="${size}" height="${size}" /></svg>`;
}
