"use client";

import Link from "next/link";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveQrButton } from "../../save-qr-button";
import {
  QR_CONTENT_TYPE_LABELS,
  type QrContentType,
  type QrFieldMap,
  type QrStyleOptions,
} from "../../types";
import type { SavedQrCode } from "@/features/library/types";
import type { QrKind } from "@/lib/qr";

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
  qrKind?: QrKind;
  shortCode?: string | null;
  savedId?: string | null;
  onSaved?: (item: SavedQrCode) => void;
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
  qrKind = "static",
  shortCode = null,
  savedId = null,
  onSaved,
}: StepDownloadProps) {
  const downloadBlocked = !canExport || busyAction !== null || (qrKind === "dynamic" && !savedId);
  const saveButton = (
    <SaveQrButton
      type={type}
      fields={fields}
      style={style}
      payload={content}
      previewUrl={previewUrl}
      disabled={!canExport || busyAction !== null}
      qrKind={qrKind}
      shortCode={shortCode}
      savedId={savedId}
      onSaved={onSaved}
    />
  );

  return (
    <section className="w-full space-y-5 text-center" aria-labelledby={headingId}>
      <div>
        <h2
          id={headingId}
          className="font-heading text-xl font-semibold tracking-tight"
        >
          {qrKind === "dynamic" ? "Save & download" : "Download"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground text-pretty">
          {QR_CONTENT_TYPE_LABELS[type]} · {style.size}px ·{" "}
          {canExport ? (
            <span className="font-medium text-brand">
              {qrKind === "dynamic" && !savedId
                ? "Save before downloading"
                : "Ready to download"}
            </span>
          ) : (
            <span className="text-destructive">Preview not ready</span>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
        {qrKind === "dynamic" ? saveButton : null}
        <Button
          type="button"
          size="lg"
          className="cta-glow w-full sm:w-auto"
          onClick={onDownloadPng}
          disabled={downloadBlocked}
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
          disabled={downloadBlocked}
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
          disabled={downloadBlocked}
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
          {qrKind === "dynamic" ? "Copy Vyru link" : "Copy content"}
        </Button>
        {qrKind !== "dynamic" ? saveButton : null}
      </div>

      {qrKind === "dynamic" && savedId ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            nativeButton={false}
            render={<Link href={`/my-qr/${savedId}#analytics`} />}
          >
            Track scans
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            nativeButton={false}
            render={<Link href={`/my-qr/${savedId}#edit-destination`} />}
          >
            Edit destination
          </Button>
        </div>
      ) : null}

      <p className="text-[11px] text-muted-foreground text-pretty">
        {qrKind === "dynamic"
          ? savedId
            ? "This download encodes the permanent Vyru redirect — not the destination URL. Changing the destination later will not change the image."
            : "Save this dynamic QR before downloading so the printed code can redirect and track scans."
          : "PNG for screens · SVG for print · PDF for documents. Saving to your account is optional — guests can still download freely."}
      </p>
    </section>
  );
}
