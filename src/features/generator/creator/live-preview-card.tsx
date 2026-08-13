"use client";

import { Loader2, QrCode } from "lucide-react";
import { QrPreview } from "./qr-preview";
import type { QrKind } from "@/lib/qr";

interface LivePreviewCardProps {
  previewUrl: string | null;
  pending: boolean;
  canExport: boolean;
  styleSize: number;
  content: string;
  statusMessage: string | null;
  emptyHint: string;
  hasError: boolean;
  qrKind?: QrKind;
}

/**
 * Chrome around the single shared QR preview (header, status, payload). The QR
 * itself lives in <QrPreview> so it can morph out of this card into the
 * download view without ever rendering a second QR.
 */
export function LivePreviewCard({
  previewUrl,
  pending,
  canExport,
  styleSize,
  content,
  statusMessage,
  emptyHint,
  hasError,
  qrKind = "static",
}: LivePreviewCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 vyru-shadow sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand">
            <QrCode className="size-3.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-semibold">QR preview</h2>
            <p className="text-[11px] text-muted-foreground text-pretty">
              {qrKind === "dynamic"
                ? "What the printed code looks like. It opens a Vyru link, not the destination directly."
                : "What the printed code looks like. Content is stored in this image."}
            </p>
          </div>
        </div>
        {canExport ? (
          <span className="shrink-0 rounded-md bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
            Ready · {styleSize}px
          </span>
        ) : pending && content ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
            <Loader2 className="size-3 animate-spin" aria-hidden />
            Updating…
          </span>
        ) : (
          <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Waiting
          </span>
        )}
      </div>

      <QrPreview
        previewUrl={previewUrl}
        pending={pending}
        statusMessage={statusMessage}
        emptyHint={emptyHint}
        hasError={hasError}
        className="max-w-[min(100%,280px)] lg:max-w-none"
      />

      <div
        className="mt-4 rounded-lg bg-muted/60 px-3 py-2 font-mono text-[11px] leading-relaxed break-all text-muted-foreground"
        aria-label={qrKind === "dynamic" ? "Encoded Vyru link" : "Encoded payload"}
      >
        <p className="mb-1 font-sans text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
          {qrKind === "dynamic" ? "Encoded in the QR" : "Encoded payload"}
        </p>
        {content || "Encoded payload will appear here."}
      </div>
    </div>
  );
}
