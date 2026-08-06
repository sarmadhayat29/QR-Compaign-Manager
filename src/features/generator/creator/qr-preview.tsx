"use client";

import { motion } from "framer-motion";
import { Loader2, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared layout id so the single QR morphs between the live and download slots. */
export const QR_PREVIEW_LAYOUT_ID = "vyru-qr-live";

interface QrPreviewProps {
  previewUrl: string | null;
  pending: boolean;
  statusMessage: string | null;
  emptyHint: string;
  hasError?: boolean;
  className?: string;
}

/**
 * The single source-of-truth QR preview. Only one instance is ever mounted, so
 * the shared `layoutId` animates it smoothly from the live-preview slot into the
 * centered download view. Respects reduced-motion via the parent MotionConfig.
 */
export function QrPreview({
  previewUrl,
  pending,
  statusMessage,
  emptyHint,
  hasError,
  className,
}: QrPreviewProps) {
  return (
    <motion.div
      layout
      layoutId={QR_PREVIEW_LAYOUT_ID}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className={cn(
        "relative mx-auto flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-white p-5 vyru-shadow dark:bg-zinc-50",
        className,
      )}
      aria-live="polite"
      aria-busy={pending}
    >
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Generated QR code preview"
          className="max-h-full max-w-full transition-opacity duration-200"
        />
      ) : (
        <div className="flex flex-col items-center gap-2.5 px-4 text-center text-sm text-muted-foreground">
          {pending ? (
            <Loader2 className="size-6 animate-spin text-brand" aria-hidden />
          ) : (
            <QrCode
              className={cn("size-10", hasError ? "text-destructive/50" : "opacity-25")}
              aria-hidden
            />
          )}
          <span className="max-w-[16rem] text-pretty">
            {statusMessage ?? emptyHint}
          </span>
        </div>
      )}
    </motion.div>
  );
}
