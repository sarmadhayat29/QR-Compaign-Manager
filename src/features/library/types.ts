import type { QrContentType, QrFieldMap, QrStyleOptions } from "@/features/generator/types";
import type { QrKind } from "@/lib/qr";

export type { QrKind };

export interface UserProfile {
  user_id: string;
  display_name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface LibraryFolder {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface SavedQrCode {
  id: string;
  user_id: string;
  label: string;
  content_type: QrContentType;
  payload: string;
  fields: QrFieldMap[QrContentType];
  style: QrStyleOptions;
  preview_data_url: string | null;
  is_favorite: boolean;
  download_count: number;
  last_downloaded_at: string | null;
  last_opened_at: string | null;
  folder_id: string | null;
  tags: string[];
  archived_at: string | null;
  qr_kind: QrKind;
  short_code: string | null;
  destination_url: string | null;
  is_active: boolean;
  total_scans: number;
  unique_scanners: number;
  last_scanned_at: string | null;
  created_at: string;
  updated_at: string;
}

export type AnalyticsRange = "7" | "30" | "90" | "all";

export interface QrScanRow {
  id?: string;
  scanned_at: string;
  visitor_hash: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  device_type: string | null;
  os: string | null;
  browser: string | null;
  referrer: string | null;
}

export interface QrScanStats {
  range: AnalyticsRange;
  isActive: boolean;
  /** All-time totals from qr_scans rows, not demo data. */
  totalScans: number;
  uniqueScanners: number;
  firstScannedAt: string | null;
  lastScannedAt: string | null;
  rangeScans: number;
  rangeUniques: number;
  rangeTruncated: boolean;
  daily: Array<{ date: string; scans: number; uniques: number }>;
  devices: Array<{ label: string; value: number }>;
  browsers: Array<{ label: string; value: number }>;
  operatingSystems: Array<{ label: string; value: number }>;
  countries: Array<{ label: string; value: number }>;
  regions: Array<{ label: string; value: number }>;
  cities: Array<{ label: string; value: number }>;
  referrers: Array<{ label: string; value: number }>;
  recent: Array<{
    id: string;
    scanned_at: string;
    country: string | null;
    region: string | null;
    city: string | null;
    device_type: string | null;
    os: string | null;
    browser: string | null;
    referrer: string | null;
  }>;
}

export interface LibraryActivity {
  id: string;
  user_id: string;
  qr_id: string | null;
  action: string;
  label: string | null;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface LibraryOverviewStats {
  total: number;
  favorites: number;
  downloads: number;
  recentCount: number;
  archived: number;
}

export interface LibraryListFilters {
  q?: string;
  contentType?: QrContentType | "all";
  folderId?: string | "all" | "none";
  tag?: string | "all";
  favoritesOnly?: boolean;
  downloadedOnly?: boolean;
  archived?: "active" | "archived" | "all";
  limit?: number;
  sort?: "updated" | "created" | "label" | "downloads";
}

export type LibraryActivityAction =
  | "created"
  | "updated"
  | "duplicated"
  | "favorited"
  | "unfavorited"
  | "archived"
  | "restored"
  | "deleted"
  | "downloaded"
  | "moved"
  | "tagged"
  | "destination_updated"
  | "activated"
  | "deactivated";
