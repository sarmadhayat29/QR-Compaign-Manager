"use client";

import {
  Contact,
  Link2,
  Mail,
  MessageSquare,
  Phone,
  Type,
  Wifi,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ContentFields } from "../content-fields";
import { StepIntro } from "../wizard";
import {
  QR_CONTENT_TYPE_LABELS,
  QR_CONTENT_TYPES,
  type QrContentType,
  type QrFieldMap,
} from "../../types";
import { historyLabel, type QrHistoryEntry } from "../../history";
import type { QrKind } from "@/lib/qr";

const TYPE_ICONS = {
  url: Link2,
  text: Type,
  email: Mail,
  phone: Phone,
  sms: MessageSquare,
  wifi: Wifi,
  vcard: Contact,
} as const;

interface StepInformationProps {
  headingId: string;
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  onSwitchType: (type: QrContentType) => void;
  onPatchFields: <T extends QrContentType>(patch: Partial<QrFieldMap[T]>) => void;
  showInfoError: boolean;
  payloadError: string | null;
  errorId: string;
  tip?: string;
  history: QrHistoryEntry[];
  onRestore: (entry: QrHistoryEntry) => void;
  onClearHistory: () => void;
  qrKind: QrKind;
  onQrKindChange: (kind: QrKind) => void;
}

export function StepInformation({
  headingId,
  type,
  fields,
  onSwitchType,
  onPatchFields,
  showInfoError,
  payloadError,
  errorId,
  tip,
  history,
  onRestore,
  onClearHistory,
  qrKind,
  onQrKindChange,
}: StepInformationProps) {
  return (
    <section className="space-y-5" aria-labelledby={headingId}>
      <StepIntro
        id={headingId}
        title="Information"
        description="Choose a QR type and enter the content to encode. Your work is kept as you move through the steps."
      />

      <div
        role="tablist"
        aria-label="QR content type"
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        onKeyDown={(e) => {
          const current = QR_CONTENT_TYPES.indexOf(type);
          if (current < 0) return;
          let next = current;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            next = (current + 1) % QR_CONTENT_TYPES.length;
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            next = (current - 1 + QR_CONTENT_TYPES.length) % QR_CONTENT_TYPES.length;
          } else if (e.key === "Home") {
            next = 0;
          } else if (e.key === "End") {
            next = QR_CONTENT_TYPES.length - 1;
          } else {
            return;
          }
          e.preventDefault();
          onSwitchType(QR_CONTENT_TYPES[next]!);
          document.getElementById(`qr-type-tab-${QR_CONTENT_TYPES[next]}`)?.focus();
        }}
      >
        {QR_CONTENT_TYPES.map((t) => {
          const Icon = TYPE_ICONS[t];
          const selected = type === t;
          return (
            <button
              key={t}
              id={`qr-type-tab-${t}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="qr-type-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onSwitchType(t)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                selected
                  ? "border-foreground bg-foreground text-background shadow-sm"
                  : "border-border bg-background/80 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-3.5 opacity-80" aria-hidden />
              {QR_CONTENT_TYPE_LABELS[t]}
            </button>
          );
        })}
      </div>

      {tip ? (
        <p className="flex items-start gap-2 rounded-lg border border-brand/25 bg-brand/8 px-3 py-2 text-xs text-foreground/80">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
          <span className="text-pretty">{tip}</span>
        </p>
      ) : null}

      <div
        id="qr-type-panel"
        role="tabpanel"
        aria-labelledby={`qr-type-tab-${type}`}
        className="space-y-4 rounded-xl border border-border bg-card/70 p-4 vyru-shadow sm:p-5"
      >
        <ContentFields
          type={type}
          fields={fields}
          onPatch={onPatchFields}
          invalid={showInfoError}
          errorId={showInfoError ? errorId : undefined}
        />
        {type === "url" ? (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-sm font-medium">QR type</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={qrKind === "static"}
                onClick={() => onQrKindChange("static")}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  qrKind === "static"
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="block font-semibold">Static</span>
                <span className="mt-0.5 block opacity-80">
                  Encodes the URL directly. Cannot be edited after printing.
                </span>
              </button>
              <button
                type="button"
                aria-pressed={qrKind === "dynamic"}
                onClick={() => onQrKindChange("dynamic")}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  qrKind === "dynamic"
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className="block font-semibold">Dynamic</span>
                <span className="mt-0.5 block opacity-80">
                  Encodes a Vyru link. Change the destination later and track scans.
                </span>
              </button>
            </div>
          </div>
        ) : null}
        {showInfoError ? (
          <p id={errorId} className="text-xs text-destructive" role="alert">
            {payloadError ?? "Enter content for this type before continuing."}
          </p>
        ) : null}
      </div>

      {history.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-heading text-sm font-semibold tracking-tight">
              Recent
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearHistory}
            >
              Clear
            </Button>
          </div>
          <ul className="flex flex-col gap-1.5">
            {history.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onRestore(entry)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background/70 px-3 py-2 text-left text-xs transition-colors hover:border-brand/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="min-w-0 truncate font-medium">
                    {entry.label || historyLabel(entry.type, "")}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {QR_CONTENT_TYPE_LABELS[entry.type]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
