import type { QrContentType, QrFieldMap, QrStyleOptions } from "./types";

export const QR_HISTORY_KEY = "vyru-qr-history";
export const QR_HISTORY_LIMIT = 8;

export interface QrHistoryEntry {
  id: string;
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  style: QrStyleOptions;
  label: string;
  savedAt: number;
}

export function loadQrHistory(): QrHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QR_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QrHistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, QR_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function pushQrHistory(
  entry: Omit<QrHistoryEntry, "id" | "savedAt">,
): QrHistoryEntry[] {
  const next: QrHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: Date.now(),
  };
  const prev = loadQrHistory().filter((item) => item.label !== next.label);
  const list = [next, ...prev].slice(0, QR_HISTORY_LIMIT);
  try {
    window.localStorage.setItem(QR_HISTORY_KEY, JSON.stringify(list));
  } catch {
    /* quota / private mode — ignore */
  }
  return list;
}

export function clearQrHistory() {
  try {
    window.localStorage.removeItem(QR_HISTORY_KEY);
  } catch {
    /* ignore */
  }
}

export function historyLabel(
  type: QrContentType,
  content: string,
): string {
  const trimmed = content.trim().replace(/\s+/g, " ");
  const short = trimmed.length > 48 ? `${trimmed.slice(0, 45)}…` : trimmed;
  return `${type.toUpperCase()} · ${short || "empty"}`;
}
