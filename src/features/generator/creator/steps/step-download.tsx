"use client";

import { Check, Copy, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveQrButton } from "../../save-qr-button";
import {
  QR_CONTENT_TYPE_LABELS,
  type QrContentType,
  type QrFieldMap,
  type QrStyleOptions,
} from "../../types";

export type BusyAction = "png" | "svg" | "pdf" | null;

interface StepDownloadProps {
  headingId: string;
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  style: QrStyleOptions;
  content: string;
  previewUrl: string | null;
  canExport: boolean;
  busyAction: BusyAction;
  copied: boolean;
  onDownloadPng: () => void;
  onDownloadSvg: () => void;
  onDownloadPdf: () => void;
  onCopy: () => void;
}

export function StepDownload({
  headingId,
  type,
  fields,
  style,
  content,
  previewUrl,
  canExport,
  busyAction,
  copied,
  onDownloadPng,
  onDownloadSvg,
  onDownloadPdf,
  onCopy,
}: StepDownloadProps) {
  return (
    <section className="w-full space-y-5 text-center" aria-labelledby={headingId}>
      <div>
        <h2
          id={headingId}
          className="font-heading text-xl font-semibold tracking-tight"
        >
          Download
        </h2>
        <p className="mt-1 text-sm text-muted-foreground text-pretty">
          {QR_CONTENT_TYPE_LABELS[type]} · {style.size}px ·{" "}
          {canExport ? (
            <span className="font-medium text-brand">Ready to download</span>
          ) : (
            <span className="text-destructive">Preview not ready</span>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
        <Button
          type="button"
          size="lg"
          className="cta-glow w-full sm:w-auto"
          onClick={onDownloadPng}
          disabled={!canExport || busyAction !== null}
        >
          {busyAction === "png" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          Download PNG
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full sm:w-auto"
          onClick={onDownloadSvg}
          disabled={!canExport || busyAction !== null}
        >
          {busyAction === "svg" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : null}
          SVG
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full sm:w-auto"
          onClick={onDownloadPdf}
          disabled={!canExport || busyAction !== null}
        >
          {busyAction === "pdf" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : null}
          PDF
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-full sm:w-auto"
          onClick={onCopy}
          disabled={!content}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          Copy payload
        </Button>
        <SaveQrButton
          type={type}
          fields={fields}
          style={style}
          payload={content}
          previewUrl={previewUrl}
          disabled={!canExport || busyAction !== null}
        />
      </div>

      <p className="text-[11px] text-muted-foreground">
        PNG for screens · SVG for print · PDF for documents. Saving to your
        account is optional — guests can still download freely.
      </p>
    </section>
  );
}
