export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function downloadSvgString(svg: string, filename: string) {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(blob, filename);
}

export async function downloadQrPdf(
  pngDataUrl: string,
  filename: string,
  pageSize = 512,
): Promise<void> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const pngBytes = dataUrlToUint8Array(pngDataUrl);
  const image = await doc.embedPng(pngBytes);
  const page = doc.addPage([pageSize, pageSize]);
  const margin = Math.round(pageSize * 0.06);
  const drawSize = pageSize - margin * 2;
  page.drawImage(image, {
    x: margin,
    y: margin,
    width: drawSize,
    height: drawSize,
  });
  const bytes = await doc.save();
  triggerDownload(
    new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }),
    filename,
  );
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1];
  if (!base64) throw new Error("Invalid PNG data URL.");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function slugFilename(prefix = "qr-code"): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return `${prefix}-${stamp}`;
}
