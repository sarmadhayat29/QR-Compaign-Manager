"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeQrStyle,
  QR_CONTENT_TYPES,
  type QrContentType,
  type QrFieldMap,
  type QrStyleOptions,
} from "@/features/generator/types";
import type {
  LibraryActivity,
  LibraryActivityAction,
  LibraryFolder,
  LibraryListFilters,
  LibraryOverviewStats,
  SavedQrCode,
  UserProfile,
} from "./types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function mapSaved(row: Record<string, unknown>): SavedQrCode {
  const contentType = row.content_type as QrContentType;
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    label: row.label as string,
    content_type: contentType,
    payload: (row.payload as string) ?? "",
    fields:
      (row.fields as QrFieldMap[QrContentType]) ??
      ({} as QrFieldMap[QrContentType]),
    style: normalizeQrStyle(row.style as Partial<QrStyleOptions>),
    preview_data_url: (row.preview_data_url as string | null) ?? null,
    is_favorite: Boolean(row.is_favorite),
    download_count: Number(row.download_count ?? 0),
    last_downloaded_at: (row.last_downloaded_at as string | null) ?? null,
    last_opened_at: (row.last_opened_at as string | null) ?? null,
    folder_id: (row.folder_id as string | null) ?? null,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    archived_at: (row.archived_at as string | null) ?? null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

function revalidateLibrary() {
  revalidatePath("/dashboard");
  revalidatePath("/my-qr");
  revalidatePath("/favorites");
  revalidatePath("/recent");
  revalidatePath("/downloads");
}

async function ensureProfile(
  userId: string,
  email?: string | null,
  name?: string | null,
) {
  const supabase = await createClient();
  await supabase.from("profiles").upsert(
    {
      user_id: userId,
      email: email ?? null,
      display_name: name ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

async function logActivity(
  userId: string,
  action: LibraryActivityAction,
  opts?: { qrId?: string | null; label?: string | null; meta?: Record<string, unknown> },
) {
  try {
    const supabase = await createClient();
    await supabase.from("library_activity").insert({
      user_id: userId,
      qr_id: opts?.qrId ?? null,
      action,
      label: opts?.label ?? null,
      meta: opts?.meta ?? {},
    });
  } catch {
    /* activity is best-effort */
  }
}

export async function getProfileAction(): Promise<ActionResult<UserProfile | null>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }
  try {
    const user = await requireUser();
    await ensureProfile(
      user.id,
      user.email,
      (user.user_metadata?.full_name as string | undefined) ?? null,
    );
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data as UserProfile | null) ?? null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function updateProfileAction(input: {
  displayName: string;
}): Promise<ActionResult<UserProfile>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }
  try {
    const user = await requireUser();
    const displayName = input.displayName.trim();
    if (displayName.length < 2) {
      return { ok: false, error: "Name must be at least 2 characters." };
    }
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .upsert({
        user_id: user.id,
        email: user.email ?? null,
        display_name: displayName,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    await supabase.auth.updateUser({ data: { full_name: displayName } });
    revalidatePath("/profile");
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { ok: true, data: data as UserProfile };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function saveQrCodeAction(input: {
  label: string;
  contentType: QrContentType;
  payload: string;
  fields: QrFieldMap[QrContentType];
  style: QrStyleOptions;
  previewDataUrl?: string | null;
  folderId?: string | null;
  tags?: string[];
}): Promise<ActionResult<SavedQrCode>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Sign in requires Supabase configuration." };
  }
  try {
    const user = await requireUser();
    if (!(QR_CONTENT_TYPES as readonly string[]).includes(input.contentType)) {
      return { ok: false, error: "Invalid QR type." };
    }
    const label = input.label.trim() || `${input.contentType.toUpperCase()} QR`;
    const preview =
      input.previewDataUrl && input.previewDataUrl.length < 900_000
        ? input.previewDataUrl
        : null;

    await ensureProfile(
      user.id,
      user.email,
      (user.user_metadata?.full_name as string | undefined) ?? null,
    );

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .insert({
        user_id: user.id,
        label,
        content_type: input.contentType,
        payload: input.payload,
        fields: input.fields,
        style: input.style,
        preview_data_url: preview,
        folder_id: input.folderId ?? null,
        tags: (input.tags ?? []).map((t) => t.trim()).filter(Boolean),
        last_opened_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, "created", { qrId: mapped.id, label: mapped.label });
    revalidateLibrary();
    return { ok: true, data: mapped };
  } catch (e) {
    return {
      ok: false,
      error:
        e instanceof Error && e.message === "Unauthorized"
          ? "Sign in to save QR codes to your account."
          : e instanceof Error
            ? e.message
            : "Could not save QR code.",
    };
  }
}

export async function listSavedQrCodesAction(
  options?: LibraryListFilters,
): Promise<ActionResult<SavedQrCode[]>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }
  try {
    const user = await requireUser();
    const supabase = await createClient();
    let query = supabase
      .from("saved_qr_codes")
      .select("*")
      .eq("user_id", user.id);

    const archived = options?.archived ?? "active";
    if (archived === "active") {
      query = query.is("archived_at", null);
    } else if (archived === "archived") {
      query = query.not("archived_at", "is", null);
    }

    if (options?.favoritesOnly) query = query.eq("is_favorite", true);
    if (options?.downloadedOnly) query = query.gt("download_count", 0);

    if (options?.contentType && options.contentType !== "all") {
      query = query.eq("content_type", options.contentType);
    }

    if (options?.folderId === "none") {
      query = query.is("folder_id", null);
    } else if (options?.folderId && options.folderId !== "all") {
      query = query.eq("folder_id", options.folderId);
    }

    if (options?.tag && options.tag !== "all") {
      query = query.contains("tags", [options.tag]);
    }

    if (options?.q?.trim()) {
      const q = options.q.trim().replace(/[%_]/g, "");
      query = query.or(`label.ilike.%${q}%,payload.ilike.%${q}%`);
    }

    const sort = options?.sort ?? "updated";
    if (sort === "label") {
      query = query.order("label", { ascending: true });
    } else if (sort === "created") {
      query = query.order("created_at", { ascending: false });
    } else if (sort === "downloads") {
      query = query.order("download_count", { ascending: false });
    } else if (options?.downloadedOnly) {
      query = query.order("last_downloaded_at", {
        ascending: false,
        nullsFirst: false,
      });
    } else {
      query = query.order("updated_at", { ascending: false });
    }

    const { data, error } = await query.limit(options?.limit ?? 200);
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      data: (data ?? []).map((row) => mapSaved(row as Record<string, unknown>)),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function getSavedQrAction(
  id: string,
): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? "Not found" };
    }
    await supabase
      .from("saved_qr_codes")
      .update({ last_opened_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
    return { ok: true, data: mapSaved(data as Record<string, unknown>) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function getLibraryOverviewAction(): Promise<
  ActionResult<LibraryOverviewStats>
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .select("id, is_favorite, download_count, updated_at, archived_at")
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };

    const rows = data ?? [];
    const active = rows.filter((r) => !r.archived_at);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return {
      ok: true,
      data: {
        total: active.length,
        favorites: active.filter((r) => r.is_favorite).length,
        downloads: active.reduce(
          (sum, r) => sum + Number(r.download_count ?? 0),
          0,
        ),
        recentCount: active.filter(
          (r) => new Date(r.updated_at as string).getTime() >= weekAgo,
        ).length,
        archived: rows.filter((r) => r.archived_at).length,
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function listFoldersAction(): Promise<ActionResult<LibraryFolder[]>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("library_folders")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as LibraryFolder[] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function createFolderAction(
  name: string,
): Promise<ActionResult<LibraryFolder>> {
  try {
    const user = await requireUser();
    const trimmed = name.trim();
    if (trimmed.length < 1) return { ok: false, error: "Enter a folder name." };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("library_folders")
      .insert({ user_id: user.id, name: trimmed })
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    revalidateLibrary();
    return { ok: true, data: data as LibraryFolder };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function deleteFolderAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    await supabase
      .from("saved_qr_codes")
      .update({ folder_id: null, updated_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("folder_id", id);
    const { error } = await supabase
      .from("library_folders")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
    revalidateLibrary();
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function listAllTagsAction(): Promise<ActionResult<string[]>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .select("tags")
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
    const set = new Set<string>();
    for (const row of data ?? []) {
      for (const tag of (row.tags as string[] | null) ?? []) {
        if (tag) set.add(tag);
      }
    }
    return { ok: true, data: [...set].sort((a, b) => a.localeCompare(b)) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function listActivityAction(
  limit = 20,
): Promise<ActionResult<LibraryActivity[]>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("library_activity")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      data: (data ?? []).map((row) => ({
        id: row.id as string,
        user_id: row.user_id as string,
        qr_id: (row.qr_id as string | null) ?? null,
        action: row.action as string,
        label: (row.label as string | null) ?? null,
        meta: (row.meta as Record<string, unknown>) ?? {},
        created_at: row.created_at as string,
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function renameSavedQrAction(
  id: string,
  label: string,
): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const trimmed = label.trim();
    if (trimmed.length < 1) return { ok: false, error: "Label required." };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .update({ label: trimmed, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, "updated", { qrId: id, label: trimmed });
    revalidateLibrary();
    revalidatePath(`/my-qr/${id}`);
    return { ok: true, data: mapped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function updateSavedQrMetaAction(input: {
  id: string;
  folderId?: string | null;
  tags?: string[];
}): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (input.folderId !== undefined) patch.folder_id = input.folderId;
    if (input.tags !== undefined) {
      patch.tags = input.tags.map((t) => t.trim()).filter(Boolean);
    }
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .update(patch)
      .eq("id", input.id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, input.tags ? "tagged" : "moved", {
      qrId: input.id,
      label: mapped.label,
    });
    revalidateLibrary();
    revalidatePath(`/my-qr/${input.id}`);
    return { ok: true, data: mapped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function toggleFavoriteAction(
  id: string,
): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("saved_qr_codes")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    if (fetchError || !existing) {
      return { ok: false, error: fetchError?.message ?? "Not found" };
    }
    const next = !existing.is_favorite;
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .update({
        is_favorite: next,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, next ? "favorited" : "unfavorited", {
      qrId: id,
      label: mapped.label,
    });
    revalidateLibrary();
    return { ok: true, data: mapped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function archiveSavedQrAction(
  id: string,
  archive = true,
): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .update({
        archived_at: archive ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, archive ? "archived" : "restored", {
      qrId: id,
      label: mapped.label,
    });
    revalidateLibrary();
    return { ok: true, data: mapped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function duplicateSavedQrAction(
  id: string,
): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("saved_qr_codes")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    if (fetchError || !existing) {
      return { ok: false, error: fetchError?.message ?? "Not found" };
    }
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .insert({
        user_id: user.id,
        label: `${existing.label as string} (copy)`,
        content_type: existing.content_type,
        payload: existing.payload,
        fields: existing.fields,
        style: existing.style,
        preview_data_url: existing.preview_data_url,
        folder_id: existing.folder_id,
        tags: existing.tags ?? [],
        is_favorite: false,
        archived_at: null,
      })
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, "duplicated", {
      qrId: mapped.id,
      label: mapped.label,
      meta: { from: id },
    });
    revalidateLibrary();
    return { ok: true, data: mapped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function recordDownloadAction(
  id: string,
): Promise<ActionResult<SavedQrCode>> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("saved_qr_codes")
      .select("download_count, label")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    if (fetchError || !existing) {
      return { ok: false, error: fetchError?.message ?? "Not found" };
    }
    const { data, error } = await supabase
      .from("saved_qr_codes")
      .update({
        download_count: Number(existing.download_count ?? 0) + 1,
        last_downloaded_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    const mapped = mapSaved(data as Record<string, unknown>);
    await logActivity(user.id, "downloaded", {
      qrId: id,
      label: existing.label as string,
    });
    revalidateLibrary();
    return { ok: true, data: mapped };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function deleteSavedQrAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("saved_qr_codes")
      .select("label")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    const { error } = await supabase
      .from("saved_qr_codes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
    await logActivity(user.id, "deleted", {
      qrId: null,
      label: (existing?.label as string | undefined) ?? "QR",
    });
    revalidateLibrary();
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}

export async function bulkLibraryAction(input: {
  ids: string[];
  action: "favorite" | "unfavorite" | "archive" | "restore" | "delete" | "move";
  folderId?: string | null;
}): Promise<ActionResult<{ count: number }>> {
  try {
    const user = await requireUser();
    const ids = [...new Set(input.ids)].filter(Boolean);
    if (ids.length === 0) return { ok: false, error: "Select at least one QR." };
    const supabase = await createClient();
    const now = new Date().toISOString();

    if (input.action === "delete") {
      const { error } = await supabase
        .from("saved_qr_codes")
        .delete()
        .eq("user_id", user.id)
        .in("id", ids);
      if (error) return { ok: false, error: error.message };
      await logActivity(user.id, "deleted", {
        label: `${ids.length} codes`,
        meta: { bulk: true, count: ids.length },
      });
    } else if (input.action === "move") {
      const { error } = await supabase
        .from("saved_qr_codes")
        .update({ folder_id: input.folderId ?? null, updated_at: now })
        .eq("user_id", user.id)
        .in("id", ids);
      if (error) return { ok: false, error: error.message };
      await logActivity(user.id, "moved", {
        label: `${ids.length} codes`,
        meta: { bulk: true, folderId: input.folderId ?? null },
      });
    } else {
      const patch: Record<string, unknown> = { updated_at: now };
      if (input.action === "favorite") patch.is_favorite = true;
      if (input.action === "unfavorite") patch.is_favorite = false;
      if (input.action === "archive") patch.archived_at = now;
      if (input.action === "restore") patch.archived_at = null;
      const { error } = await supabase
        .from("saved_qr_codes")
        .update(patch)
        .eq("user_id", user.id)
        .in("id", ids);
      if (error) return { ok: false, error: error.message };
      const actionMap = {
        favorite: "favorited",
        unfavorite: "unfavorited",
        archive: "archived",
        restore: "restored",
      } as const;
      await logActivity(user.id, actionMap[input.action], {
        label: `${ids.length} codes`,
        meta: { bulk: true, count: ids.length },
      });
    }

    revalidateLibrary();
    return { ok: true, data: { count: ids.length } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unauthorized" };
  }
}
