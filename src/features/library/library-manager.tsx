"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Copy,
  Download,
  FolderPlus,
  Grid2X2,
  Heart,
  List,
  MoreHorizontal,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QR_CONTENT_TYPE_LABELS, QR_CONTENT_TYPES } from "@/features/generator/types";
import {
  archiveSavedQrAction,
  bulkLibraryAction,
  createFolderAction,
  deleteSavedQrAction,
  duplicateSavedQrAction,
  recordDownloadAction,
  toggleFavoriteAction,
} from "@/features/library/actions";
import { LibraryEmptyState } from "@/features/library/library-empty-state";
import {
  downloadSavedQrPng,
  formatQrCreatedDate,
  qrDestinationLabel,
} from "@/features/library/qr-download";
import type { LibraryFolder, SavedQrCode } from "@/features/library/types";
import { cn } from "@/lib/utils";

type ViewMode = "grid" | "list";
type KindFilter = "all" | "static" | "dynamic";

export function LibraryManager({
  initialItems,
  folders,
  tags,
  preset,
  title,
  description,
}: {
  initialItems: SavedQrCode[];
  folders: LibraryFolder[];
  tags: string[];
  preset?: "all" | "favorites" | "downloads" | "recent";
  title: string;
  description: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [itemSource, setItemSource] = useState(initialItems);
  const [view, setView] = useState<ViewMode>("grid");
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [folderId, setFolderId] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [archived, setArchived] = useState<"active" | "archived">("active");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  if (initialItems !== itemSource) {
    setItemSource(initialItems);
    setItems(initialItems);
    setSelected(new Set());
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((item) => {
      if (archived === "active" && item.archived_at) return false;
      if (archived === "archived" && !item.archived_at) return false;
      if (preset === "favorites" && !item.is_favorite) return false;
      if (preset === "downloads" && item.download_count < 1) return false;
      if (type !== "all" && item.content_type !== type) return false;
      if (kind !== "all" && item.qr_kind !== kind) return false;
      if (folderId === "none" && item.folder_id) return false;
      if (
        folderId !== "all" &&
        folderId !== "none" &&
        item.folder_id !== folderId
      ) {
        return false;
      }
      if (tag !== "all" && !item.tags.includes(tag)) return false;
      if (!needle) return true;
      return (
        item.label.toLowerCase().includes(needle) ||
        item.payload.toLowerCase().includes(needle) ||
        (item.destination_url ?? "").toLowerCase().includes(needle) ||
        item.tags.some((t) => t.toLowerCase().includes(needle))
      );
    });
  }, [items, q, type, kind, folderId, tag, archived, preset]);

  const folderName = (id: string | null) =>
    id ? folders.find((f) => f.id === id)?.name ?? "Folder" : "Unfiled";

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(filtered.map((i) => i.id)));
  }

  function runBulk(
    action: "favorite" | "unfavorite" | "archive" | "restore" | "delete" | "move",
    moveFolderId?: string | null,
  ) {
    const ids = [...selected];
    if (ids.length === 0) {
      toast.error("Select at least one QR.");
      return;
    }
    if (action === "delete" && !window.confirm(`Delete ${ids.length} QR code(s)?`)) {
      return;
    }
    startTransition(async () => {
      const result = await bulkLibraryAction({
        ids,
        action,
        folderId: moveFolderId,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Updated ${result.data.count} item(s)`);
      setSelected(new Set());
      router.refresh();
    });
  }

  function createFolder() {
    const name = window.prompt("Folder name");
    if (!name?.trim()) return;
    startTransition(async () => {
      const result = await createFolderAction(name);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Folder created");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={createFolder}>
            <FolderPlus className="size-3.5" />
            New folder
          </Button>
          <Button size="sm" nativeButton={false} render={<Link href="/template/custom" />}>
            Create QR
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/60 p-3 sm:p-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search label, payload, or tags…"
              className="pl-8"
              aria-label="Search QR codes"
            />
          </div>
          <div className="flex min-w-0 flex-wrap gap-2">
            <Select value={type} onValueChange={(v) => setType(v ?? "all")}>
              <SelectTrigger className="h-8 min-w-0 flex-1 sm:w-[130px] sm:flex-none" aria-label="Filter by content type">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {QR_CONTENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {QR_CONTENT_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={kind}
              onValueChange={(v) => setKind((v as KindFilter) ?? "all")}
            >
              <SelectTrigger className="h-8 min-w-0 flex-1 sm:w-[130px] sm:flex-none" aria-label="Filter by QR kind">
                <SelectValue placeholder="Kind" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Static & dynamic</SelectItem>
                <SelectItem value="dynamic">Dynamic</SelectItem>
                <SelectItem value="static">Static</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={folderId}
              onValueChange={(v) => setFolderId(v ?? "all")}
            >
              <SelectTrigger className="h-8 min-w-0 flex-1 sm:w-[140px] sm:flex-none" aria-label="Filter by folder">
                <SelectValue placeholder="Folder" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All folders</SelectItem>
                <SelectItem value="none">Unfiled</SelectItem>
                {folders.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={tag} onValueChange={(v) => setTag(v ?? "all")}>
              <SelectTrigger className="h-8 min-w-0 flex-1 sm:w-[130px] sm:flex-none" aria-label="Filter by tag">
                <SelectValue placeholder="Tag" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tags</SelectItem>
                {tags.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {preset === "all" ? (
              <Select
                value={archived}
                onValueChange={(v) =>
                  setArchived((v as "active" | "archived") ?? "active")
                }
              >
                <SelectTrigger className="h-8 min-w-0 flex-1 sm:w-[130px] sm:flex-none" aria-label="Archive filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            ) : null}
            <div className="inline-flex rounded-lg border border-border p-0.5">
              <button
                type="button"
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-md",
                  view === "grid" && "bg-muted",
                )}
                aria-pressed={view === "grid"}
                aria-label="Grid view"
                onClick={() => setView("grid")}
              >
                <Grid2X2 className="size-3.5" />
              </button>
              <button
                type="button"
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-md",
                  view === "list" && "bg-muted",
                )}
                aria-pressed={view === "list"}
                aria-label="List view"
                onClick={() => setView("list")}
              >
                <List className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        {selected.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
            <span className="text-xs text-muted-foreground">
              {selected.size} selected
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => runBulk("favorite")}
            >
              <Heart className="size-3.5" />
              Favorite
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => runBulk("archive")}
            >
              <Archive className="size-3.5" />
              Archive
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => runBulk("restore")}
            >
              Restore
            </Button>
            {folders.length > 0 ? (
              <Select
                onValueChange={(v) => {
                  const value = typeof v === "string" ? v : null;
                  if (!value) return;
                  runBulk("move", value === "none" ? null : value);
                }}
              >
                <SelectTrigger className="h-7 w-[140px]">
                  <SelectValue placeholder="Move to…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unfiled</SelectItem>
                  {folders.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Button
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => runBulk("delete")}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <LibraryEmptyState
          icon={q ? "search" : "qr"}
          title={q ? "No matches" : "No QR codes here yet"}
          description={
            q
              ? "Try a different search or clear filters."
              : "Generate a code on the public page and save it to your account. Guests can still download without signing in."
          }
        />
      ) : view === "grid" ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <li key={item.id}>
              <QrCard
                item={item}
                folderName={folderName(item.folder_id)}
                selected={selected.has(item.id)}
                onToggleSelect={() => toggleSelect(item.id)}
                pending={pending}
                onRefresh={() => router.refresh()}
              />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-3">
          {filtered.length > 1 ? (
            <li className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={filtered.length > 0 && selected.size === filtered.length}
                onChange={toggleSelectAll}
                aria-label="Select all"
              />
              Select all
            </li>
          ) : null}
          {filtered.map((item) => (
            <li key={item.id}>
              <QrListRow
                item={item}
                folderName={folderName(item.folder_id)}
                selected={selected.has(item.id)}
                onToggleSelect={() => toggleSelect(item.id)}
                pending={pending}
                onRefresh={() => router.refresh()}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QrThumb({
  item,
  className,
}: {
  item: SavedQrCode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-md border border-border bg-white dark:bg-zinc-50",
        className,
      )}
    >
      {item.preview_data_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.preview_data_url}
          alt={`QR preview for ${item.label}`}
          className="size-full object-contain p-1"
        />
      ) : (
        <span className="px-2 text-center text-[10px] text-muted-foreground">
          No preview
        </span>
      )}
    </span>
  );
}

function QrKindBadges({ item }: { item: SavedQrCode }) {
  return (
    <>
      <Badge variant={item.qr_kind === "dynamic" ? "default" : "secondary"}>
        {item.qr_kind === "dynamic" ? "Dynamic" : "Static"}
      </Badge>
      {item.qr_kind === "dynamic" ? (
        <Badge variant="outline">{item.is_active ? "Active" : "Paused"}</Badge>
      ) : (
        <Badge variant="outline" className="font-normal">
          Not tracked
        </Badge>
      )}
      {item.archived_at ? <Badge variant="secondary">Archived</Badge> : null}
    </>
  );
}

function QrMeta({
  item,
  folderName,
  compact,
}: {
  item: SavedQrCode;
  folderName: string;
  compact?: boolean;
}) {
  const destination = qrDestinationLabel(item);
  return (
    <div className="min-w-0">
      <Link
        href={`/my-qr/${item.id}`}
        className="font-heading text-sm font-semibold tracking-tight hover:underline"
      >
        {item.label}
      </Link>
      <div className="mt-1.5 flex flex-wrap gap-1">
        <Badge variant="outline">{QR_CONTENT_TYPE_LABELS[item.content_type]}</Badge>
        <QrKindBadges item={item} />
        {!compact ? (
          <Badge variant="secondary" className="font-normal">
            {folderName}
          </Badge>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground/80">
          {item.qr_kind === "dynamic" ? "Opens" : "Contains"}
        </span>{" "}
        <span className="break-all font-mono" title={destination}>
          {destination}
        </span>
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Created {formatQrCreatedDate(item.created_at)}
        {item.qr_kind === "dynamic"
          ? ` · ${item.total_scans} scan${item.total_scans === 1 ? "" : "s"}`
          : null}
      </p>
      {!compact && item.tags.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {item.tags.map((t) => (
            <span
              key={t}
              className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
            >
              #{t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function QrCard({
  item,
  folderName,
  selected,
  onToggleSelect,
  pending,
  onRefresh,
}: {
  item: SavedQrCode;
  folderName: string;
  selected: boolean;
  onToggleSelect: () => void;
  pending: boolean;
  onRefresh: () => void;
}) {
  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-colors",
        selected ? "border-brand ring-1 ring-brand/30" : "border-border",
      )}
    >
      <div className="relative flex aspect-square items-center justify-center bg-white p-5 dark:bg-zinc-50">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="absolute top-3 left-3 z-[1] size-4"
          aria-label={`Select ${item.label}`}
        />
        {item.is_favorite ? (
          <Heart className="absolute top-3 right-3 size-4 fill-brand text-brand" />
        ) : null}
        {item.preview_data_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.preview_data_url}
            alt={`QR preview for ${item.label}`}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <span className="text-xs text-muted-foreground">No preview</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <QrMeta item={item} folderName={folderName} />
        <RowActions item={item} pending={pending} onRefresh={onRefresh} />
      </div>
    </article>
  );
}

function QrListRow({
  item,
  folderName,
  selected,
  onToggleSelect,
  pending,
  onRefresh,
}: {
  item: SavedQrCode;
  folderName: string;
  selected: boolean;
  onToggleSelect: () => void;
  pending: boolean;
  onRefresh: () => void;
}) {
  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-start",
        selected ? "border-brand ring-1 ring-brand/30" : "border-border",
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="mt-1 size-4 shrink-0"
          aria-label={`Select ${item.label}`}
        />
        <QrThumb item={item} className="size-16 shrink-0" />
        <QrMeta item={item} folderName={folderName} compact />
      </div>
      <div className="min-w-0 sm:ml-auto sm:shrink-0">
        <RowActions item={item} pending={pending} onRefresh={onRefresh} />
      </div>
    </article>
  );
}

function RowActions({
  item,
  pending,
  onRefresh,
}: {
  item: SavedQrCode;
  pending: boolean;
  onRefresh: () => void;
}) {
  const [busy, startTransition] = useTransition();
  const disabled = pending || busy;
  const editHref =
    item.qr_kind === "dynamic"
      ? `/my-qr/${item.id}#edit-destination`
      : `/my-qr/${item.id}#details`;

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        size="sm"
        variant="outline"
        nativeButton={false}
        render={<Link href={`/my-qr/${item.id}`} />}
      >
        Preview
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          startTransition(async () => {
            try {
              await downloadSavedQrPng(item);
              const result = await recordDownloadAction(item.id);
              if (!result.ok) toast.error(result.error);
              else onRefresh();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Download failed");
            }
          });
        }}
      >
        <Download className="size-3.5" />
        Download
      </Button>
      {item.qr_kind === "dynamic" ? (
        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={<Link href={`/my-qr/${item.id}#analytics`} />}
        >
          Track
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="outline"
        nativeButton={false}
        render={<Link href={editHref} />}
      >
        Edit
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={disabled}
          render={<Button size="sm" variant="ghost" aria-label="More actions" />}
        >
          <MoreHorizontal className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuItem
            disabled={disabled}
            onClick={() => {
              startTransition(async () => {
                const result = await toggleFavoriteAction(item.id);
                if (!result.ok) toast.error(result.error);
                else onRefresh();
              });
            }}
          >
            <Heart
              className={cn("size-3.5", item.is_favorite && "fill-brand text-brand")}
            />
            {item.is_favorite ? "Unfavorite" : "Favorite"}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={disabled}
            onClick={() => {
              startTransition(async () => {
                const result = await duplicateSavedQrAction(item.id);
                if (!result.ok) toast.error(result.error);
                else {
                  toast.success("Duplicated");
                  onRefresh();
                }
              });
            }}
          >
            <Copy className="size-3.5" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={disabled}
            onClick={() => {
              startTransition(async () => {
                const result = await archiveSavedQrAction(item.id, !item.archived_at);
                if (!result.ok) toast.error(result.error);
                else {
                  toast.success(item.archived_at ? "Restored" : "Archived");
                  onRefresh();
                }
              });
            }}
          >
            <Archive className="size-3.5" />
            {item.archived_at ? "Restore" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={disabled}
            onClick={() => {
              if (!window.confirm("Delete this QR code?")) return;
              startTransition(async () => {
                const result = await deleteSavedQrAction(item.id);
                if (!result.ok) toast.error(result.error);
                else {
                  toast.success("Deleted");
                  onRefresh();
                }
              });
            }}
          >
            <Trash2 className="size-3.5" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
