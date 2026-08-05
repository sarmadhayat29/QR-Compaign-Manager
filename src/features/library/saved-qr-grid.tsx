"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Heart, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QR_CONTENT_TYPE_LABELS } from "@/features/generator/types";
import {
  deleteSavedQrAction,
  recordDownloadAction,
  toggleFavoriteAction,
} from "@/features/library/actions";
import type { SavedQrCode } from "@/features/library/types";
import { cn } from "@/lib/utils";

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

export function SavedQrGrid({
  items,
  emptyTitle,
  emptyDescription,
}: {
  items: SavedQrCode[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <p className="font-heading text-base font-semibold">{emptyTitle}</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground text-pretty">
          {emptyDescription}
        </p>
        <Button className="mt-5" render={<Link href="/#generator" />}>
          Open generator
        </Button>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.id}>
          <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex aspect-square items-center justify-center bg-white p-6 dark:bg-zinc-50">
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
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate font-heading text-sm font-semibold">
                    {item.label}
                  </h3>
                  <Badge variant="outline" className="shrink-0">
                    {QR_CONTENT_TYPE_LABELS[item.content_type]}
                  </Badge>
                </div>
                <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                  {item.payload || "—"}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {item.download_count} download
                  {item.download_count === 1 ? "" : "s"}
                  {item.last_downloaded_at
                    ? ` · last ${new Date(item.last_downloaded_at).toLocaleDateString()}`
                    : ""}
                </p>
              </div>

              <div className="mt-auto flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pending && pendingId === item.id}
                  onClick={() => {
                    setPendingId(item.id);
                    startTransition(async () => {
                      downloadPreview(item);
                      const result = await recordDownloadAction(item.id);
                      if (!result.ok) toast.error(result.error);
                      else router.refresh();
                      setPendingId(null);
                    });
                  }}
                >
                  <Download className="size-3.5" />
                  PNG
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={pending && pendingId === item.id}
                  onClick={() => {
                    setPendingId(item.id);
                    startTransition(async () => {
                      const result = await toggleFavoriteAction(item.id);
                      if (!result.ok) toast.error(result.error);
                      else {
                        toast.success(
                          result.data.is_favorite
                            ? "Added to favorites"
                            : "Removed from favorites",
                        );
                        router.refresh();
                      }
                      setPendingId(null);
                    });
                  }}
                  aria-pressed={item.is_favorite}
                  aria-label={
                    item.is_favorite ? "Remove from favorites" : "Add to favorites"
                  }
                >
                  <Heart
                    className={cn(
                      "size-3.5",
                      item.is_favorite && "fill-brand text-brand",
                    )}
                  />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={pending && pendingId === item.id}
                  onClick={() => {
                    if (!window.confirm("Delete this saved QR code?")) return;
                    setPendingId(item.id);
                    startTransition(async () => {
                      const result = await deleteSavedQrAction(item.id);
                      if (!result.ok) toast.error(result.error);
                      else {
                        toast.success("Deleted");
                        router.refresh();
                      }
                      setPendingId(null);
                    });
                  }}
                  aria-label="Delete"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
