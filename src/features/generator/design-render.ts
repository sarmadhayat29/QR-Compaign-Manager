import QRCode from "qrcode";
import type { QrStyleOptions } from "./types";

function isFinderCell(row: number, col: number, size: number): boolean {
  const inTL = row < 7 && col < 7;
  const inTR = row < 7 && col >= size - 7;
  const inBL = row >= size - 7 && col < 7;
  return inTL || inTR || inBL;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  addRoundRect(ctx, x, y, w, h, r);
  ctx.closePath();
}

function addRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
}

function createModuleFill(
  ctx: CanvasRenderingContext2D,
  style: QrStyleOptions,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): string | CanvasGradient {
  if (style.gradientDirection === "none") {
    return style.fgColor;
  }
  if (style.gradientDirection === "radial") {
    const g = ctx.createRadialGradient(
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      0,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      Math.max(x1 - x0, y1 - y0) / 2,
    );
    g.addColorStop(0, style.fgColor);
    g.addColorStop(1, style.gradientColor);
    return g;
  }
  let gx0 = x0;
  let gy0 = y0;
  let gx1 = x1;
  let gy1 = y1;
  if (style.gradientDirection === "horizontal") {
    gy0 = (y0 + y1) / 2;
    gy1 = gy0;
  } else if (style.gradientDirection === "vertical") {
    gx0 = (x0 + x1) / 2;
    gx1 = gx0;
  }
  const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
  g.addColorStop(0, style.fgColor);
  g.addColorStop(1, style.gradientColor);
  return g;
}

function drawBodyModule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  style: QrStyleOptions["bodyStyle"],
) {
  const pad = size * 0.08;
  switch (style) {
    case "dots": {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "diamond": {
      ctx.beginPath();
      ctx.moveTo(x + size / 2, y + pad);
      ctx.lineTo(x + size - pad, y + size / 2);
      ctx.lineTo(x + size / 2, y + size - pad);
      ctx.lineTo(x + pad, y + size / 2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "rounded": {
      ctx.beginPath();
      addRoundRect(ctx, x + pad * 0.5, y + pad * 0.5, size - pad, size - pad, size * 0.28);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      ctx.fillRect(x, y, size, size);
    }
  }
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  module: number,
  eyeStyle: QrStyleOptions["eyeStyle"],
  fill: string | CanvasGradient,
) {
  const outer = module * 7;
  const ring = module;
  const inner = module * 3;
  const innerOffset = module * 2;
  const ix = originX + innerOffset;
  const iy = originY + innerOffset;

  ctx.fillStyle = fill;

  switch (eyeStyle) {
    case "circle": {
      ctx.beginPath();
      ctx.arc(originX + outer / 2, originY + outer / 2, outer / 2, 0, Math.PI * 2);
      ctx.arc(
        originX + outer / 2,
        originY + outer / 2,
        outer / 2 - ring,
        0,
        Math.PI * 2,
        true,
      );
      ctx.fill("evenodd");
      ctx.beginPath();
      ctx.arc(ix + inner / 2, iy + inner / 2, inner / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "rounded":
    case "leaf": {
      const outerR = module * (eyeStyle === "leaf" ? 2.2 : 1.2);
      const holeR = module * (eyeStyle === "leaf" ? 1.4 : 0.8);
      const pupilR = module * (eyeStyle === "leaf" ? 1.1 : 0.7);
      ctx.beginPath();
      addRoundRect(ctx, originX, originY, outer, outer, outerR);
      addRoundRect(
        ctx,
        originX + ring,
        originY + ring,
        outer - ring * 2,
        outer - ring * 2,
        holeR,
      );
      ctx.closePath();
      ctx.fill("evenodd");
      ctx.beginPath();
      addRoundRect(ctx, ix, iy, inner, inner, pupilR);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.rect(originX, originY, outer, outer);
      ctx.rect(
        originX + ring,
        originY + ring,
        outer - ring * 2,
        outer - ring * 2,
      );
      ctx.fill("evenodd");
      ctx.fillRect(ix, iy, inner, inner);
    }
  }
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  style: QrStyleOptions,
  size: number,
) {
  if (style.frameStyle === "none") return;
  const pad = Math.max(8, size * 0.035);
  ctx.strokeStyle = style.frameColor;
  ctx.lineWidth = Math.max(2, size * 0.012);

  if (style.frameStyle === "simple") {
    ctx.beginPath();
    addRoundRect(ctx, pad, pad, size - pad * 2, size - pad * 2, style.cornerRadius || 8);
    ctx.closePath();
    ctx.stroke();
    return;
  }

  if (style.frameStyle === "badge") {
    const r = Math.max(12, style.cornerRadius || size * 0.06);
    ctx.beginPath();
    addRoundRect(ctx, pad, pad, size - pad * 2, size - pad * 2, r);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = Math.max(1, size * 0.006);
    ctx.beginPath();
    addRoundRect(
      ctx,
      pad * 1.8,
      pad * 1.8,
      size - pad * 3.6,
      size - pad * 3.6,
      Math.max(8, r * 0.7),
    );
    ctx.closePath();
    ctx.stroke();
    return;
  }

  // ticket
  const notch = size * 0.04;
  ctx.beginPath();
  ctx.moveTo(pad + notch, pad);
  ctx.lineTo(size - pad - notch, pad);
  ctx.quadraticCurveTo(size - pad, pad, size - pad, pad + notch);
  ctx.lineTo(size - pad, size - pad - notch);
  ctx.quadraticCurveTo(size - pad, size - pad, size - pad - notch, size - pad);
  ctx.lineTo(pad + notch, size - pad);
  ctx.quadraticCurveTo(pad, size - pad, pad, size - pad - notch);
  ctx.lineTo(pad, pad + notch);
  ctx.quadraticCurveTo(pad, pad, pad + notch, pad);
  ctx.closePath();
  ctx.stroke();
}

function paintBackground(
  ctx: CanvasRenderingContext2D,
  style: QrStyleOptions,
  size: number,
) {
  if (style.backgroundStyle === "transparent") {
    ctx.clearRect(0, 0, size, size);
    return;
  }
  if (style.backgroundStyle === "gradient") {
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, style.backgroundColor);
    g.addColorStop(1, style.backgroundGradientTo);
    ctx.fillStyle = g;
    if (style.cornerRadius > 0) {
      ctx.beginPath();
      addRoundRect(ctx, 0, 0, size, size, style.cornerRadius);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(0, 0, size, size);
    }
    return;
  }
  ctx.fillStyle = style.backgroundColor || style.bgColor;
  if (style.cornerRadius > 0) {
    ctx.beginPath();
    addRoundRect(ctx, 0, 0, size, size, style.cornerRadius);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(0, 0, size, size);
  }
}

/**
 * Custom designer renderer — matrix from `qrcode`, styled modules/eyes/frames on canvas.
 * Preserves encoding via QRCode.create; only presentation is custom.
 */
export async function renderDesignedQrPng(
  content: string,
  style: QrStyleOptions,
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("QR designer requires a browser environment.");
  }

  const qr = QRCode.create(content, {
    errorCorrectionLevel: style.errorCorrectionLevel,
  });
  const matrixSize = qr.modules.size;
  const canvasSize = Math.max(128, style.size);
  const canvas = document.createElement("canvas");
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create canvas for QR designer.");

  paintBackground(ctx, style, canvasSize);

  if (style.cornerRadius > 0) {
    ctx.save();
    ctx.beginPath();
    addRoundRect(ctx, 0, 0, canvasSize, canvasSize, style.cornerRadius);
    ctx.closePath();
    ctx.clip();
  }

  const quiet = Math.max(0, style.margin);
  const modulesWithQuiet = matrixSize + quiet * 2;
  const modulePx = canvasSize / modulesWithQuiet;
  const offset = quiet * modulePx;

  // Quiet / module light plane (when background is not already the QR light color)
  if (style.backgroundStyle !== "transparent") {
    ctx.fillStyle = style.bgColor;
    const inset = style.frameStyle === "none" ? 0 : canvasSize * 0.04;
    ctx.beginPath();
    addRoundRect(
      ctx,
      inset,
      inset,
      canvasSize - inset * 2,
      canvasSize - inset * 2,
      Math.max(0, style.cornerRadius - inset),
    );
    ctx.closePath();
    ctx.fill();
  }

  const fill = createModuleFill(
    ctx,
    style,
    offset,
    offset,
    offset + matrixSize * modulePx,
    offset + matrixSize * modulePx,
  );

  ctx.fillStyle = fill;
  for (let row = 0; row < matrixSize; row++) {
    for (let col = 0; col < matrixSize; col++) {
      if (!qr.modules.get(row, col)) continue;
      if (isFinderCell(row, col, matrixSize)) continue;
      const x = offset + col * modulePx;
      const y = offset + row * modulePx;
      drawBodyModule(ctx, x, y, modulePx, style.bodyStyle);
    }
  }

  const eyes: [number, number][] = [
    [0, 0],
    [0, matrixSize - 7],
    [matrixSize - 7, 0],
  ];
  for (const [row, col] of eyes) {
    drawEye(
      ctx,
      offset + col * modulePx,
      offset + row * modulePx,
      modulePx,
      style.eyeStyle,
      fill,
    );
  }

  drawFrame(ctx, style, canvasSize);

  if (style.cornerRadius > 0) {
    ctx.restore();
  }

  return canvas.toDataURL("image/png");
}

export async function renderDesignedQrSvg(
  content: string,
  style: QrStyleOptions,
): Promise<string> {
  // Vector SVG for advanced styles is approximated by embedding the designed PNG.
  const png = await renderDesignedQrPng(content, style);
  const size = style.size;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="QR code"><image href="${png}" width="${size}" height="${size}" /></svg>`;
}
