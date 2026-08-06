"use client";

import { Loader2, QrCode } from "lucide-react";
import { QrPreview } from "./qr-preview";

interface LivePreviewCardProps {
  previewUrl: string | null;
  pending: boolean;
  canExport: boolean;
  styleSize: number;
  content: string;
  statusMessage: string | null;
  emptyHint: string;
  hasError: boolean;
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
}: LivePreviewCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 vyru-shadow sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand/10 text-brand">
            <QrCode className="size-3.5" aria-hidden />
          </span>
          <h2 className="font-heading text-sm font-semibold">Live preview</h2>
        </div>
        {canExport ? (
          <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
            Ready · {styleSize}px
          </span>
        ) : pending && content ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Loader2 className="size-3 animate-spin" aria-hidden />
            Updating…
          </span>
        ) : (
          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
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
        className="max-w-[280px] lg:max-w-none"
      />

      <div
        className="mt-4 rounded-lg bg-muted/60 px-3 py-2 font-mono text-[11px] leading-relaxed break-all text-muted-foreground"
        aria-label="Encoded payload"
      >
        {content || "Encoded payload will appear here."}
      </div>
    </div>
  );
}
