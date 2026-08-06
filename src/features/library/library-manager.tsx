"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Copy,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import type { LibraryFolder, SavedQrCode } from "@/features/library/types";
import { cn } from "@/lib/utils";

type ViewMode = "grid" | "list";

function downloadPreview(item: SavedQrCode) {
  if (!item.preview_data_url) {
    toast.error("No preview file stored for this QR.");
    return;
  }
  const a = document.createElement("a");
  a.href = item.preview_data_url;
  a.download = `${item.label.replace(/[^\w\-]+/g, "-").toLowerCase() || "qr"}.png`;
  a.click();
}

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
  const [view, setView] = useState<ViewMode>("grid");
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");
  const [folderId, setFolderId] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [archived, setArchived] = useState<"active" | "archived">("active");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setItems(initialItems);
    setSelected(new Set());
  }, [initialItems]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((item) => {
      if (archived === "active" && item.archived_at) return false;
      if (archived === "archived" && !item.archived_at) return false;
      if (preset === "favorites" && !item.is_favorite) return false;
      if (preset === "downloads" && item.download_count < 1) return false;
      if (type !== "all" && item.content_type !== type) return false;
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
        item.tags.some((t) => t.toLowerCase().includes(needle))
      );
    });
  }, [items, q, type, folderId, tag, archived, preset]);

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
          <Button size="sm" nativeButton={false} render={<Link href="/#generator" />}>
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
          <div className="flex flex-wrap gap-2">
            <Select value={type} onValueChange={(v) => setType(v ?? "all")}>
              <SelectTrigger className="w-[130px]" aria-label="Filter by type">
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
              value={folderId}
              onValueChange={(v) => setFolderId(v ?? "all")}
            >
              <SelectTrigger className="w-[140px]" aria-label="Filter by folder">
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
              <SelectTrigger className="w-[130px]" aria-label="Filter by tag">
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
                <SelectTrigger className="w-[130px]" aria-label="Archive filter">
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
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <input
                    type="checkbox"
                    checked={
                      filtered.length > 0 && selected.size === filtered.length
                    }
                    onChange={toggleSelectAll}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead>QR</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden lg:table-cell">Folder</TableHead>
                <TableHead className="hidden sm:table-cell">Tags</TableHead>
                <TableHead className="hidden md:table-cell">Downloads</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id} data-state={selected.has(item.id) ? "selected" : undefined}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`Select ${item.label}`}
                    />
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/my-qr/${item.id}`}
                      className="flex min-w-0 items-center gap-3 hover:underline"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white dark:bg-zinc-50">
                        {item.preview_data_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.preview_data_url}
                            alt=""
                            className="size-full object-contain p-1"
                          />
                        ) : (
                          <MoreHorizontal className="size-3 text-muted-foreground" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {item.label}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-muted-foreground">
                          {item.payload || "—"}
                        </span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="outline">
                      {QR_CONTENT_TYPE_LABELS[item.content_type]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {folderName(item.folder_id)}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex max-w-[160px] flex-wrap gap-1">
                      {item.tags.length === 0 ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        item.tags.slice(0, 3).map((t) => (
                          <Badge key={t} variant="secondary" className="text-[10px]">
                            {t}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {item.download_count}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActions
                      item={item}
                      pending={pending}
                      onRefresh={() => router.refresh()}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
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
            alt=""
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <span className="text-xs text-muted-foreground">No preview</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <Link
            href={`/my-qr/${item.id}`}
            className="font-heading text-sm font-semibold tracking-tight hover:underline"
          >
            {item.label}
          </Link>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Badge variant="outline">
              {QR_CONTENT_TYPE_LABELS[item.content_type]}
            </Badge>
            <Badge variant="secondary" className="font-normal">
              {folderName}
            </Badge>
          </div>
          {item.tags.length > 0 ? (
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

  return (
    <div className="flex flex-wrap gap-1">
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          startTransition(async () => {
            downloadPreview(item);
            const result = await recordDownloadAction(item.id);
            if (!result.ok) toast.error(result.error);
            else onRefresh();
          });
        }}
      >
        PNG
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={disabled}
        aria-label="Favorite"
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
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={disabled}
        aria-label="Duplicate"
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
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={disabled}
        aria-label={item.archived_at ? "Restore" : "Archive"}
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
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={disabled}
        aria-label="Delete"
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
      </Button>
    </div>
  );
}
