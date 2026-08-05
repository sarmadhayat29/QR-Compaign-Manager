import type { QrContentType, QrFieldMap, QrStyleOptions } from "@/features/generator/types";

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
  created_at: string;
  updated_at: string;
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
  | "tagged";
