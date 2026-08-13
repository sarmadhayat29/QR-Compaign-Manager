"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Archive,
  ArrowLeft,
  Copy,
  Download,
  Heart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QR_CONTENT_TYPE_LABELS } from "@/features/generator/types";
import {
  archiveSavedQrAction,
  deleteSavedQrAction,
  duplicateSavedQrAction,
  recordDownloadAction,
  renameSavedQrAction,
  toggleDynamicQrActiveAction,
  toggleFavoriteAction,
  updateDynamicQrAction,
  updateSavedQrMetaAction,
} from "@/features/library/actions";
import type { AnalyticsRange, LibraryFolder, QrScanStats, SavedQrCode } from "@/features/library/types";
import { QrTrackingPanel } from "@/features/library/qr-tracking-panel";
import { downloadSavedQrPng } from "@/features/library/qr-download";
import { Switch } from "@/components/ui/switch";
import { qrRedirectUrl } from "@/lib/qr";
import { cn } from "@/lib/utils";

export function QrDetailClient({
  item: initial,
  folders,
  stats,
  range,
  statsError,
}: {
  item: SavedQrCode;
  folders: LibraryFolder[];
  stats: QrScanStats | null;
  range: AnalyticsRange;
  statsError?: string | null;
}) {
  const router = useRouter();
  const [item, setItem] = useState(initial);
  const [label, setLabel] = useState(initial.label);
  const [tagInput, setTagInput] = useState(initial.tags.join(", "));
  const [destination, setDestination] = useState(initial.destination_url ?? "");
  const [pending, startTransition] = useTransition();

  function downloadPng() {
    startTransition(async () => {
      try {
        await downloadSavedQrPng(item);
        const result = await recordDownloadAction(item.id);
        if (result.ok) setItem(result.data);
        else toast.error(result.error);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Download failed");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/my-qr" />}>
          <ArrowLeft className="size-3.5" />
          Back to library
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="font-heading text-sm font-semibold">Final QR preview</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground text-pretty">
              {item.qr_kind === "dynamic"
                ? "This is the printed code. It opens a permanent Vyru link, then redirects to the destination."
                : "This is the printed code. Content is stored in the image and cannot be changed later."}
            </p>
          </div>
          <div className="flex aspect-square max-h-[min(100vw-2rem,28rem)] items-center justify-center bg-white p-6 sm:p-8 dark:bg-zinc-50">
            {item.preview_data_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.preview_data_url}
                alt={`Final QR preview for ${item.label}`}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <p className="text-sm text-muted-foreground">No preview available</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {QR_CONTENT_TYPE_LABELS[item.content_type]}
              </Badge>
              <Badge
                variant={item.qr_kind === "dynamic" ? "default" : "secondary"}
              >
                {item.qr_kind === "dynamic" ? "Dynamic" : "Static"}
              </Badge>
              {item.qr_kind === "dynamic" && !item.is_active ? (
                <Badge variant="secondary">Paused</Badge>
              ) : null}
              {item.is_favorite ? (
                <Badge className="bg-brand/15 text-brand hover:bg-brand/15">
                  Favorite
                </Badge>
              ) : null}
              {item.archived_at ? (
                <Badge variant="secondary">Archived</Badge>
              ) : null}
            </div>
            <h1 className="mt-3 font-heading text-2xl font-semibold tracking-tight">
              {item.label}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Created {new Date(item.created_at).toLocaleDateString()}
            </p>
            {item.qr_kind === "dynamic" ? (
              <div className="mt-3 space-y-1">
                <p className="text-xs text-muted-foreground">
                  Printed QR opens{" "}
                  <span className="break-all font-mono">
                    {item.short_code
                      ? qrRedirectUrl(item.short_code)
                      : item.payload || "—"}
                  </span>
                </p>
                {item.destination_url ? (
                  <p className="text-xs text-muted-foreground">
                    Current destination:{" "}
                    <span className="break-all font-mono">{item.destination_url}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
                {item.payload || "—"}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadPng} disabled={pending}>
              <Download className="size-3.5" />
              Download PNG
            </Button>
            {item.qr_kind === "dynamic" ? (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="#analytics" />}
              >
                Track
              </Button>
            ) : null}
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const result = await toggleFavoriteAction(item.id);
                  if (!result.ok) toast.error(result.error);
                  else {
                    setItem(result.data);
                    toast.success(
                      result.data.is_favorite ? "Favorited" : "Unfavorited",
                    );
                  }
                });
              }}
            >
              <Heart
                className={cn(
                  "size-3.5",
                  item.is_favorite && "fill-brand text-brand",
                )}
              />
              Favorite
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const result = await duplicateSavedQrAction(item.id);
                  if (!result.ok) toast.error(result.error);
                  else {
                    toast.success("Duplicated");
                    router.push(`/my-qr/${result.data.id}`);
                    router.refresh();
                  }
                });
              }}
            >
              <Copy className="size-3.5" />
              Duplicate
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const result = await archiveSavedQrAction(
                    item.id,
                    !item.archived_at,
                  );
                  if (!result.ok) toast.error(result.error);
                  else {
                    setItem(result.data);
                    toast.success(
                      result.data.archived_at ? "Archived" : "Restored",
                    );
                  }
                });
              }}
            >
              <Archive className="size-3.5" />
              {item.archived_at ? "Restore" : "Archive"}
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("Delete this QR permanently?")) return;
                startTransition(async () => {
                  const result = await deleteSavedQrAction(item.id);
                  if (!result.ok) toast.error(result.error);
                  else {
                    toast.success("Deleted");
                    router.push("/my-qr");
                    router.refresh();
                  }
                });
              }}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>

          {item.qr_kind === "dynamic" ? (
            <form
              id="edit-destination"
              className="scroll-mt-24 space-y-4 rounded-xl border border-border bg-card p-4"
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const result = await updateDynamicQrAction({
                    id: item.id,
                    destinationUrl: destination,
                  });
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  setItem(result.data);
                  setDestination(result.data.destination_url ?? "");
                  toast.success("Destination updated — printed QR is unchanged");
                  router.refresh();
                });
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Edit destination</p>
                  <p className="text-xs text-muted-foreground">
                    Your printed QR code does not need to change.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="qr-active" className="text-xs">
                    {item.is_active ? "Active" : "Paused"}
                  </Label>
                  <Switch
                    id="qr-active"
                    checked={item.is_active}
                    disabled={pending}
                    onCheckedChange={(checked) => {
                      startTransition(async () => {
                        const result = await toggleDynamicQrActiveAction(
                          item.id,
                          Boolean(checked),
                        );
                        if (!result.ok) toast.error(result.error);
                        else {
                          setItem(result.data);
                          toast.success(
                            result.data.is_active
                              ? "QR is active"
                              : "QR paused — scans will not redirect",
                          );
                          router.refresh();
                        }
                      });
                    }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qr-destination">Destination URL</Label>
                <Input
                  id="qr-destination"
                  type="url"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="https://example.com"
                />
                <p className="text-xs text-muted-foreground">
                  Editing updates the live redirect. Your printed QR code does
                  not need to change.
                </p>
              </div>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Update destination"}
              </Button>
            </form>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4">
              <p className="text-sm font-medium">Static QR — cannot be edited</p>
              <p className="mt-1 text-xs text-muted-foreground text-pretty">
                This image already contains its destination. Changing the name
                or folder below does not change a printed copy. Scans are not
                tracked. Create a new QR — or a dynamic QR — if you need a
                different destination or analytics.
              </p>
            </div>
          )}

          <form
            id="details"
            className="scroll-mt-24 space-y-4 rounded-xl border border-border bg-card p-4"
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const rename = await renameSavedQrAction(item.id, label);
                if (!rename.ok) {
                  toast.error(rename.error);
                  return;
                }
                const tags = tagInput
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean);
                const meta = await updateSavedQrMetaAction({
                  id: item.id,
                  tags,
                  folderId: item.folder_id,
                });
                if (!meta.ok) {
                  toast.error(meta.error);
                  return;
                }
                setItem(meta.data);
                toast.success("Details saved");
                router.refresh();
              });
            }}
          >
            <div>
              <p className="text-sm font-medium">Library details</p>
              <p className="text-xs text-muted-foreground">
                Name, folder, and tags for organizing this QR in your account.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="qr-label">Label</Label>
              <Input
                id="qr-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Folder</Label>
              <Select
                value={item.folder_id ?? "none"}
                onValueChange={(v) => {
                  const folderId = !v || v === "none" ? null : v;
                  startTransition(async () => {
                    const result = await updateSavedQrMetaAction({
                      id: item.id,
                      folderId,
                    });
                    if (!result.ok) toast.error(result.error);
                    else {
                      setItem(result.data);
                      toast.success("Folder updated");
                    }
                  });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Folder" />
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
            </div>
            <div className="space-y-2">
              <Label htmlFor="qr-tags">Tags</Label>
              <Input
                id="qr-tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="menu, patio, summer"
              />
              <p className="text-xs text-muted-foreground">
                Comma-separated. Used for filtering in the library.
              </p>
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save details"}
            </Button>
            {item.qr_kind === "static" ? (
              <p className="text-xs text-muted-foreground">
                Saving details does not modify the printed QR image.
              </p>
            ) : null}
          </form>

          <dl className="grid gap-3 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Downloads</dt>
              <dd className="mt-0.5 font-medium">{item.download_count}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Updated</dt>
              <dd className="mt-0.5 font-medium">
                {new Date(item.updated_at).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Created</dt>
              <dd className="mt-0.5 font-medium">
                {new Date(item.created_at).toLocaleString()}
              </dd>
            </div>
            {item.qr_kind === "dynamic" ? (
              <div>
                <dt className="text-xs text-muted-foreground">Scans</dt>
                <dd className="mt-0.5 font-medium">
                  {stats
                    ? `${stats.totalScans} total · ${stats.uniqueScanners} unique`
                    : "See analytics below"}
                </dd>
              </div>
            ) : (
              <div>
                <dt className="text-xs text-muted-foreground">Last opened</dt>
                <dd className="mt-0.5 font-medium">
                  {item.last_opened_at
                    ? new Date(item.last_opened_at).toLocaleString()
                    : "—"}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {item.qr_kind === "dynamic" ? (
        <QrTrackingPanel
          qrId={item.id}
          stats={stats}
          range={range}
          redirectUrl={
            item.short_code
              ? qrRedirectUrl(item.short_code)
              : item.payload
          }
          error={statsError}
        />
      ) : null}
    </div>
  );
}
