"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Contact,
  Copy,
  Download,
  Link2,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  QrCode,
  Type,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { QrErrorCorrectionLevel } from "@/lib/qr";
import { composeQrPng, composeQrSvg } from "./compose";
import { DesignerPanel } from "./designer-panel";
import {
  downloadDataUrl,
  downloadQrPdf,
  downloadSvgString,
  slugFilename,
} from "./download";
import {
  clearQrHistory,
  historyLabel,
  loadQrHistory,
  pushQrHistory,
  type QrHistoryEntry,
} from "./history";
import { buildQrPayload } from "./payload";
import { PrintPreviews } from "./print-previews";
import { SaveQrButton } from "./save-qr-button";
import {
  DEFAULT_QR_STYLE,
  emptyFieldsFor,
  normalizeQrStyle,
  QR_CONTENT_TYPE_LABELS,
  QR_CONTENT_TYPES,
  type QrContentType,
  type QrFieldMap,
  type QrStyleOptions,
  type WifiEncryption,
} from "./types";

const TYPE_ORDER = QR_CONTENT_TYPES;

const TYPE_ICONS = {
  url: Link2,
  text: Type,
  email: Mail,
  phone: Phone,
  sms: MessageSquare,
  wifi: Wifi,
  vcard: Contact,
} as const;

const WIZARD_STEPS = [
  { id: 1, label: "Information", short: "Info" },
  { id: 2, label: "Designer", short: "Design" },
  { id: 3, label: "Preview", short: "Preview" },
  { id: 4, label: "Download", short: "Download" },
] as const;

type WizardStepId = (typeof WIZARD_STEPS)[number]["id"];

export function QrGenerator() {
  const [step, setStep] = useState<WizardStepId>(1);
  const [stepDirection, setStepDirection] = useState<"forward" | "back">(
    "forward",
  );
  const [infoAttempted, setInfoAttempted] = useState(false);
  const [type, setType] = useState<QrContentType>("url");
  const [fields, setFields] = useState<QrFieldMap[QrContentType]>(
    emptyFieldsFor("url"),
  );
  const [style, setStyle] = useState<QrStyleOptions>(DEFAULT_QR_STYLE);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [payloadError, setPayloadError] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const [busyAction, setBusyAction] = useState<"png" | "svg" | "pdf" | null>(
    null,
  );
  const [history, setHistory] = useState<QrHistoryEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewId = useId();
  const stepPanelId = useId();

  useEffect(() => {
    setHistory(loadQrHistory());
  }, []);

  useEffect(() => {
    function resolveType(detail: unknown): QrContentType | null {
      if (
        typeof detail === "string" &&
        (QR_CONTENT_TYPES as readonly string[]).includes(detail)
      ) {
        return detail as QrContentType;
      }
      if (
        detail &&
        typeof detail === "object" &&
        "type" in detail &&
        typeof (detail as { type: unknown }).type === "string" &&
        (QR_CONTENT_TYPES as readonly string[]).includes(
          (detail as { type: string }).type,
        )
      ) {
        return (detail as { type: QrContentType }).type;
      }
      return null;
    }

    function onSelectType(event: Event) {
      const next = resolveType((event as CustomEvent<unknown>).detail);
      if (!next) return;
      setType(next);
      setFields(emptyFieldsFor(next));
      setCopied(false);
      setInfoAttempted(false);
      setStepDirection("back");
      setStep(1);
    }
    window.addEventListener("vyru:select-qr-type", onSelectType);
    return () => window.removeEventListener("vyru:select-qr-type", onSelectType);
  }, []);

  const payload = buildQrPayload(type, fields as never);
  const content = payload.content;
  const validationError = payload.error;

  useEffect(() => {
    setPayloadError(validationError);
  }, [validationError]);

  useEffect(() => {
    if (!content || validationError) {
      setPreviewUrl(null);
      setGenerateError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      startTransition(async () => {
        try {
          const ecl: QrErrorCorrectionLevel =
            logoDataUrl &&
            (style.errorCorrectionLevel === "L" ||
              style.errorCorrectionLevel === "M")
              ? "H"
              : style.errorCorrectionLevel;

          const url = await composeQrPng(
            content,
            {
              ...style,
              size: Math.min(style.size, 640),
              errorCorrectionLevel: ecl,
            },
            logoDataUrl ? { dataUrl: logoDataUrl } : null,
          );
          if (!cancelled) {
            setPreviewUrl(url);
            setGenerateError(null);
          }
        } catch (e) {
          if (!cancelled) {
            setPreviewUrl(null);
            setGenerateError(
              e instanceof Error ? e.message : "Failed to generate QR code.",
            );
          }
        }
      });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [content, validationError, style, logoDataUrl]);

  const infoValid = Boolean(content && !validationError);
  const canExport = Boolean(content && !validationError && previewUrl);

  function goToStep(next: WizardStepId, direction?: "forward" | "back") {
    setStepDirection(direction ?? (next > step ? "forward" : "back"));
    setStep(next);
  }

  function canReachStep(target: WizardStepId): boolean {
    if (target <= step) return true;
    if (target >= 2 && !infoValid) return false;
    if (target >= 4 && !canExport) return false;
    return true;
  }

  function handleStepClick(target: WizardStepId) {
    if (!canReachStep(target)) {
      if (!infoValid) {
        setInfoAttempted(true);
        toast.error("Add valid content before continuing.");
        goToStep(1, "back");
      } else if (target >= 4 && !canExport) {
        toast.error("Wait for a valid preview before downloading.");
        goToStep(3, "forward");
      }
      return;
    }
    goToStep(target);
  }

  function handleNext() {
    if (step === 1) {
      setInfoAttempted(true);
      if (!infoValid) {
        toast.error(
          validationError ?? "Fill in the required fields to continue.",
        );
        return;
      }
      goToStep(2, "forward");
      return;
    }
    if (step === 2) {
      goToStep(3, "forward");
      return;
    }
    if (step === 3) {
      if (!canExport) {
        toast.error(
          generateError ??
            validationError ??
            "Preview is not ready yet. Check your content and try again.",
        );
        return;
      }
      goToStep(4, "forward");
    }
  }

  function handleBack() {
    if (step <= 1) return;
    goToStep((step - 1) as WizardStepId, "back");
  }

  function switchType(next: QrContentType) {
    setType(next);
    setFields(emptyFieldsFor(next));
    setCopied(false);
    setInfoAttempted(false);
  }

  function patchFields<T extends QrContentType>(
    patch: Partial<QrFieldMap[T]>,
  ) {
    setFields((prev) => ({ ...prev, ...patch }));
  }

  function updateStyle<K extends keyof QrStyleOptions>(
    key: K,
    value: QrStyleOptions[K],
  ) {
    setStyle((prev) => ({ ...prev, [key]: value }));
  }

  function patchStyle(patch: Partial<QrStyleOptions>) {
    setStyle((prev) => ({ ...prev, ...patch }));
  }

  function resetAll() {
    setType("url");
    setFields(emptyFieldsFor("url"));
    setStyle(DEFAULT_QR_STYLE);
    setLogoDataUrl(null);
    setCopied(false);
    setPayloadError(null);
    setGenerateError(null);
    setInfoAttempted(false);
    goToStep(1, "back");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function resetDesigner() {
    setStyle(DEFAULT_QR_STYLE);
    setLogoDataUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.message("Designer reset to defaults");
  }

  async function onLogoSelected(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose a PNG, JPG, or SVG image.");
      return;
    }
    if (file.size > 1_500_000) {
      toast.error("Logo must be under 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
        if (
          style.errorCorrectionLevel === "L" ||
          style.errorCorrectionLevel === "M"
        ) {
          updateStyle("errorCorrectionLevel", "H");
          toast.message("Error correction raised to H for logo reliability.");
        }
      }
    };
    reader.readAsDataURL(file);
  }

  async function withRenderStyle() {
    if (!content || validationError) {
      throw new Error(validationError ?? "Nothing to encode yet.");
    }
    const ecl: QrErrorCorrectionLevel =
      logoDataUrl &&
      (style.errorCorrectionLevel === "L" ||
        style.errorCorrectionLevel === "M")
        ? "H"
        : style.errorCorrectionLevel;
    return {
      content,
      style: { ...style, errorCorrectionLevel: ecl },
      logo: logoDataUrl ? { dataUrl: logoDataUrl } : null,
    };
  }

  function rememberCurrent() {
    if (!content || validationError) return;
    setHistory(
      pushQrHistory({
        type,
        fields,
        style,
        label: historyLabel(type, content),
      }),
    );
  }

  async function handleDownloadPng() {
    setBusyAction("png");
    try {
      const { content: c, style: s, logo } = await withRenderStyle();
      const dataUrl = await composeQrPng(c, s, logo);
      downloadDataUrl(dataUrl, `${slugFilename()}.png`);
      rememberCurrent();
      toast.success("PNG downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "PNG download failed");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDownloadSvg() {
    setBusyAction("svg");
    try {
      const { content: c, style: s, logo } = await withRenderStyle();
      const svg = await composeQrSvg(c, s, logo);
      downloadSvgString(svg, `${slugFilename()}.svg`);
      rememberCurrent();
      toast.success("SVG downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "SVG download failed");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDownloadPdf() {
    setBusyAction("pdf");
    try {
      const { content: c, style: s, logo } = await withRenderStyle();
      const dataUrl = await composeQrPng(c, s, logo);
      await downloadQrPdf(
        dataUrl,
        `${slugFilename()}.pdf`,
        Math.max(s.size ?? 512, 400),
      );
      rememberCurrent();
      toast.success("PDF downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "PDF download failed");
    } finally {
      setBusyAction(null);
    }
  }

  function restoreHistory(entry: QrHistoryEntry) {
    setType(entry.type);
    setFields(entry.fields);
    setStyle(normalizeQrStyle(entry.style));
    setLogoDataUrl(null);
    setCopied(false);
    setInfoAttempted(false);
    goToStep(1, "back");
    toast.message("Restored from recent history");
  }

  async function handleCopy() {
    if (!content || validationError) {
      toast.error(validationError ?? "Nothing to copy");
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Content copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  const errorId = `${previewId}-error`;
  const statusMessage =
    payloadError ??
    generateError ??
    (pending && content ? "Updating preview…" : null);
  const emptyHint =
    type === "url"
      ? "Enter a website URL to see a live preview."
      : "Fill in the fields to see a live preview.";
  const showInfoError = infoAttempted && Boolean(payloadError || !content);

  const livePreviewMobile = (
    <LivePreviewPanel
      previewId={`${previewId}-mobile`}
      previewUrl={previewUrl}
      pending={pending}
      canExport={canExport}
      styleSize={style.size}
      content={content}
      statusMessage={statusMessage}
      emptyHint={emptyHint}
      generateError={generateError}
      payloadError={payloadError}
    />
  );

  const livePreviewDesktop = (
    <LivePreviewPanel
      previewId={`${previewId}-desktop`}
      previewUrl={previewUrl}
      pending={pending}
      canExport={canExport}
      styleSize={style.size}
      content={content}
      statusMessage={statusMessage}
      emptyHint={emptyHint}
      generateError={generateError}
      payloadError={payloadError}
    />
  );

  return (
    <div className="space-y-6 pb-24 sm:pb-0">
      <WizardProgress
        step={step}
        canReachStep={canReachStep}
        onStepClick={handleStepClick}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)] lg:gap-10">
        <div className="min-w-0 space-y-5">
          <div className="lg:hidden">{livePreviewMobile}</div>

          <div
            id={stepPanelId}
            key={step}
            className={cn(
              "wizard-step-panel",
              stepDirection === "forward"
                ? "wizard-step-forward"
                : "wizard-step-back",
            )}
            role="group"
            aria-labelledby={`wizard-step-${step}-title`}
          >
            {step === 1 ? (
              <section className="space-y-5" aria-labelledby="wizard-step-1-title">
                <StepIntro
                  id="wizard-step-1-title"
                  title="Information"
                  description="Choose a QR type and enter the content to encode. Your work is kept as you move through the wizard."
                />

                <div
                  role="tablist"
                  aria-label="QR content type"
                  className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
                  onKeyDown={(e) => {
                    const current = TYPE_ORDER.indexOf(type);
                    if (current < 0) return;
                    let next = current;
                    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                      next = (current + 1) % TYPE_ORDER.length;
                    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                      next = (current - 1 + TYPE_ORDER.length) % TYPE_ORDER.length;
                    } else if (e.key === "Home") {
                      next = 0;
                    } else if (e.key === "End") {
                      next = TYPE_ORDER.length - 1;
                    } else {
                      return;
                    }
                    e.preventDefault();
                    switchType(TYPE_ORDER[next]!);
                    const tab = document.getElementById(
                      `qr-type-tab-${TYPE_ORDER[next]}`,
                    );
                    tab?.focus();
                  }}
                >
                  {TYPE_ORDER.map((t) => {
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
                        onClick={() => switchType(t)}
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

                <div
                  id="qr-type-panel"
                  role="tabpanel"
                  aria-labelledby={`qr-type-tab-${type}`}
                  className="space-y-4 rounded-xl border border-border bg-card/70 p-4 vyru-shadow sm:p-5"
                >
                  <ContentFields
                    type={type}
                    fields={fields}
                    onPatch={patchFields}
                    invalid={showInfoError}
                    errorId={showInfoError ? errorId : undefined}
                  />
                  {showInfoError ? (
                    <p
                      id={errorId}
                      className="text-xs text-destructive"
                      role="alert"
                    >
                      {payloadError ??
                        "Enter content for this type before continuing."}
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
                        onClick={() => {
                          clearQrHistory();
                          setHistory([]);
                        }}
                      >
                        Clear
                      </Button>
                    </div>
                    <ul className="flex flex-col gap-1.5">
                      {history.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => restoreHistory(entry)}
                            className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background/70 px-3 py-2 text-left text-xs transition-colors hover:border-brand/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <span className="min-w-0 truncate font-medium">
                              {entry.label}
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
            ) : null}

            {step === 2 ? (
              <section className="space-y-5" aria-labelledby="wizard-step-2-title">
                <DesignerPanel
                  style={style}
                  logoDataUrl={logoDataUrl}
                  fileInputRef={fileInputRef}
                  onUpdateStyle={updateStyle}
                  onPatchStyle={patchStyle}
                  onLogoSelected={(file) => void onLogoSelected(file)}
                  onClearLogo={() => {
                    setLogoDataUrl(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  onReset={resetDesigner}
                />
                <div className="lg:hidden">
                  <PrintPreviews previewUrl={previewUrl} pending={pending} />
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section className="space-y-5" aria-labelledby="wizard-step-3-title">
                <StepIntro
                  id="wizard-step-3-title"
                  title="Preview"
                  description="Confirm the live code before export. Change earlier steps anytime — your content and style stay saved."
                />

                <div className="overflow-hidden rounded-xl border border-border bg-card/70 vyru-shadow">
                  <div
                    className="flex aspect-square max-h-[min(72vw,420px)] w-full items-center justify-center bg-white p-6 dark:bg-zinc-50 sm:max-h-[480px] sm:p-10"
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
                          <Loader2
                            className="size-5 animate-spin text-brand"
                            aria-hidden
                          />
                        ) : (
                          <QrCode className="size-9 opacity-25" aria-hidden />
                        )}
                        <span className="max-w-[16rem] text-pretty">
                          {statusMessage ?? emptyHint}
                        </span>
                      </div>
                    )}
                  </div>

                  <dl className="grid gap-3 border-t border-border p-4 text-sm sm:grid-cols-2 sm:p-5">
                    <div>
                      <dt className="text-xs text-muted-foreground">Type</dt>
                      <dd className="mt-0.5 font-medium">
                        {QR_CONTENT_TYPE_LABELS[type]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Export size</dt>
                      <dd className="mt-0.5 font-medium">
                        {style.size} × {style.size} px
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Payload</dt>
                      <dd className="mt-0.5 break-all font-mono text-xs leading-relaxed text-muted-foreground">
                        {content || "—"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            ) : null}

            {step === 4 ? (
              <section className="space-y-5" aria-labelledby="wizard-step-4-title">
                <StepIntro
                  id="wizard-step-4-title"
                  title="Download"
                  description="Export PNG for everyday use, SVG for print, or PDF for documents. Copy the encoded payload when you need it."
                />

                <div className="space-y-4 rounded-xl border border-border bg-card/70 p-4 vyru-shadow sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="mx-auto size-28 shrink-0 overflow-hidden rounded-lg border border-border bg-white p-2 dark:bg-zinc-50 sm:mx-0">
                      {previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewUrl}
                          alt=""
                          className="size-full object-contain"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center">
                          <QrCode className="size-8 opacity-25" aria-hidden />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1 text-center sm:text-left">
                      <p className="font-heading text-sm font-semibold">
                        {QR_CONTENT_TYPE_LABELS[type]} · {style.size}px
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {content || "No payload"}
                      </p>
                      {canExport ? (
                        <p className="text-xs font-medium text-brand">
                          Ready to download
                        </p>
                      ) : (
                        <p className="text-xs text-destructive">
                          Preview not ready — go back and fix content.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button
                      type="button"
                      size="lg"
                      className="cta-glow w-full sm:w-auto"
                      onClick={() => void handleDownloadPng()}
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
                      onClick={() => void handleDownloadSvg()}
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
                      onClick={() => void handleDownloadPdf()}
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
                      onClick={() => void handleCopy()}
                      disabled={!content || Boolean(validationError)}
                    >
                      {copied ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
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
                    PNG for screens · SVG for print · PDF for documents. Saving
                    to your account is optional — guests can still download
                    freely.
                  </p>
                </div>
              </section>
            ) : null}
          </div>

          <WizardNav
            step={step}
            onBack={handleBack}
            onNext={handleNext}
            nextDisabled={
              (step === 1 && infoAttempted && !infoValid) ||
              (step === 3 && !canExport && Boolean(content))
            }
            className="hidden sm:flex"
          />
        </div>

        <aside
          className="hidden lg:sticky lg:top-20 lg:block lg:self-start"
          aria-label="Live QR preview"
        >
          <div className="space-y-4">
            {livePreviewDesktop}
            {step === 2 ? (
              <PrintPreviews previewUrl={previewUrl} pending={pending} />
            ) : null}
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur supports-backdrop-filter:bg-background/80 sm:hidden">
        <WizardNav
          step={step}
          onBack={handleBack}
          onNext={handleNext}
          nextDisabled={
            (step === 1 && infoAttempted && !infoValid) ||
            (step === 3 && !canExport && Boolean(content))
          }
          className="mx-auto max-w-6xl"
        />
      </div>
    </div>
  );
}

function StepIntro({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description: string;
}) {
  return (
    <div>
      <h3 id={id} className="font-heading text-lg font-semibold tracking-tight">
        {title}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground text-pretty">
        {description}
      </p>
    </div>
  );
}

function WizardProgress({
  step,
  canReachStep,
  onStepClick,
}: {
  step: WizardStepId;
  canReachStep: (id: WizardStepId) => boolean;
  onStepClick: (id: WizardStepId) => void;
}) {
  return (
    <nav aria-label="Creation wizard progress" className="w-full">
      <ol className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {WIZARD_STEPS.map((item, index) => {
          const active = step === item.id;
          const done = step > item.id;
          const reachable = canReachStep(item.id);
          return (
            <li key={item.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onStepClick(item.id)}
                disabled={!reachable && item.id > step}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "group flex w-full flex-col items-center gap-1.5 rounded-lg px-1 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 sm:items-start sm:px-2",
                  active && "bg-brand/8",
                )}
              >
                <span className="flex w-full items-center gap-2">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                      active &&
                        "border-brand bg-brand text-brand-foreground",
                      done &&
                        !active &&
                        "border-brand/40 bg-brand/15 text-brand",
                      !active &&
                        !done &&
                        "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {done && !active ? (
                      <Check className="size-3.5" aria-hidden />
                    ) : (
                      item.id
                    )}
                  </span>
                  <span
                    className={cn(
                      "hidden h-px flex-1 sm:block",
                      index === WIZARD_STEPS.length - 1 && "sm:hidden",
                      done || active ? "bg-brand/40" : "bg-border",
                    )}
                    aria-hidden
                  />
                </span>
                <span
                  className={cn(
                    "w-full truncate text-[10px] font-medium sm:text-xs",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function WizardNav({
  step,
  onBack,
  onNext,
  nextDisabled,
  className,
}: {
  step: WizardStepId;
  onBack: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  className?: string;
}) {
  const isLast = step === 4;
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3",
        className,
      )}
    >
      <Button
        type="button"
        variant="outline"
        onClick={onBack}
        disabled={step <= 1}
      >
        <ChevronLeft className="size-3.5" aria-hidden />
        Back
      </Button>
      {!isLast ? (
        <Button
          type="button"
          className="cta-glow min-w-28"
          onClick={onNext}
          disabled={nextDisabled}
        >
          Next
          <ChevronRight className="size-3.5 opacity-80" aria-hidden />
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">
          Step {step} of {WIZARD_STEPS.length}
        </p>
      )}
    </div>
  );
}

function LivePreviewPanel({
  previewId,
  previewUrl,
  pending,
  canExport,
  styleSize,
  content,
  statusMessage,
  emptyHint,
  generateError,
  payloadError,
}: {
  previewId: string;
  previewUrl: string | null;
  pending: boolean;
  canExport: boolean;
  styleSize: number;
  content: string;
  statusMessage: string | null;
  emptyHint: string;
  generateError: string | null;
  payloadError: string | null;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 vyru-shadow sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand/10 text-brand">
            <QrCode className="size-3.5" aria-hidden />
          </span>
          <h3 className="font-heading text-sm font-semibold">Live preview</h3>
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

      <div
        id={previewId}
        className="relative mx-auto flex aspect-square max-w-[280px] items-center justify-center rounded-lg border border-border bg-white p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:bg-zinc-50 lg:max-w-none"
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
              <Loader2 className="size-5 animate-spin text-brand" aria-hidden />
            ) : generateError || payloadError ? (
              <QrCode className="size-9 text-destructive/50" aria-hidden />
            ) : (
              <QrCode className="size-9 opacity-25" aria-hidden />
            )}
            <span className="max-w-[16rem] text-pretty">
              {statusMessage ?? emptyHint}
            </span>
          </div>
        )}
      </div>

      {generateError ? (
        <p className="mt-3 text-xs text-destructive" role="alert">
          {generateError}
        </p>
      ) : null}

      <div
        className="mt-4 rounded-lg bg-muted/60 px-3 py-2 font-mono text-[11px] leading-relaxed break-all text-muted-foreground"
        aria-label="Encoded payload"
      >
        {content || "Encoded payload will appear here."}
      </div>
    </div>
  );
}

interface ContentFieldsProps {
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  onPatch: <T extends QrContentType>(patch: Partial<QrFieldMap[T]>) => void;
  invalid: boolean;
  errorId?: string;
}

function ContentFields({
  type,
  fields,
  onPatch,
  invalid,
  errorId,
}: ContentFieldsProps) {
  switch (type) {
    case "url": {
      const f = fields as QrFieldMap["url"];
      return (
        <div className="space-y-2">
          <Label htmlFor="qr-url">Website URL</Label>
          <Input
            id="qr-url"
            type="url"
            inputMode="url"
            placeholder="https://example.com"
            value={f.url}
            aria-invalid={invalid}
            aria-describedby={errorId}
            onChange={(e) => onPatch({ url: e.target.value })}
            autoComplete="url"
          />
        </div>
      );
    }
    case "text": {
      const f = fields as QrFieldMap["text"];
      return (
        <div className="space-y-2">
          <Label htmlFor="qr-text">Text</Label>
          <Textarea
            id="qr-text"
            placeholder="Any plain text…"
            value={f.text}
            aria-invalid={invalid}
            aria-describedby={errorId}
            onChange={(e) => onPatch({ text: e.target.value })}
            rows={4}
          />
        </div>
      );
    }
    case "email": {
      const f = fields as QrFieldMap["email"];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-email-to">To</Label>
            <Input
              id="qr-email-to"
              type="email"
              placeholder="hello@company.com"
              value={f.to}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ to: e.target.value })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-email-subject">Subject</Label>
            <Input
              id="qr-email-subject"
              value={f.subject}
              onChange={(e) => onPatch({ subject: e.target.value })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-email-body">Body</Label>
            <Textarea
              id="qr-email-body"
              value={f.body}
              onChange={(e) => onPatch({ body: e.target.value })}
              rows={3}
            />
          </div>
        </div>
      );
    }
    case "phone": {
      const f = fields as QrFieldMap["phone"];
      return (
        <div className="space-y-2">
          <Label htmlFor="qr-phone">Phone number</Label>
          <Input
            id="qr-phone"
            type="tel"
            placeholder="+1 555 010 1234"
            value={f.phone}
            aria-invalid={invalid}
            aria-describedby={errorId}
            onChange={(e) => onPatch({ phone: e.target.value })}
          />
        </div>
      );
    }
    case "sms": {
      const f = fields as QrFieldMap["sms"];
      return (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="qr-sms-phone">Phone number</Label>
            <Input
              id="qr-sms-phone"
              type="tel"
              placeholder="+1 555 010 1234"
              value={f.phone}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="qr-sms-message">Message</Label>
            <Textarea
              id="qr-sms-message"
              value={f.message}
              onChange={(e) => onPatch({ message: e.target.value })}
              rows={3}
            />
          </div>
        </div>
      );
    }
    case "wifi": {
      const f = fields as QrFieldMap["wifi"];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="qr-wifi-ssid">Network name (SSID)</Label>
            <Input
              id="qr-wifi-ssid"
              value={f.ssid}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ ssid: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Encryption</Label>
            <Select
              value={f.encryption}
              onValueChange={(v) =>
                onPatch({ encryption: (v ?? "WPA") as WifiEncryption })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WPA">WPA / WPA2</SelectItem>
                <SelectItem value="WEP">WEP</SelectItem>
                <SelectItem value="nopass">None</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="qr-wifi-pass">Password</Label>
            <Input
              id="qr-wifi-pass"
              type="password"
              value={f.password}
              disabled={f.encryption === "nopass"}
              aria-invalid={invalid}
              aria-describedby={errorId}
              onChange={(e) => onPatch({ password: e.target.value })}
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Switch
              checked={f.hidden}
              onCheckedChange={(checked) => onPatch({ hidden: checked })}
              id="qr-wifi-hidden"
            />
            <Label htmlFor="qr-wifi-hidden" className="font-normal">
              Hidden network
            </Label>
          </div>
        </div>
      );
    }
    case "vcard": {
      const f = fields as QrFieldMap["vcard"];
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            id="vc-first"
            label="First name"
            value={f.firstName}
            invalid={invalid}
            errorId={errorId}
            onChange={(v) => onPatch({ firstName: v })}
          />
          <Field
            id="vc-last"
            label="Last name"
            value={f.lastName}
            onChange={(v) => onPatch({ lastName: v })}
          />
          <Field
            id="vc-org"
            label="Organization"
            value={f.organization}
            onChange={(v) => onPatch({ organization: v })}
          />
          <Field
            id="vc-title"
            label="Title"
            value={f.title}
            onChange={(v) => onPatch({ title: v })}
          />
          <Field
            id="vc-phone"
            label="Phone"
            value={f.phone}
            onChange={(v) => onPatch({ phone: v })}
          />
          <Field
            id="vc-email"
            label="Email"
            value={f.email}
            onChange={(v) => onPatch({ email: v })}
          />
          <div className="space-y-2 sm:col-span-2">
            <Field
              id="vc-web"
              label="Website"
              value={f.website}
              onChange={(v) => onPatch({ website: v })}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Field
              id="vc-street"
              label="Street"
              value={f.street}
              onChange={(v) => onPatch({ street: v })}
            />
          </div>
          <Field
            id="vc-city"
            label="City"
            value={f.city}
            onChange={(v) => onPatch({ city: v })}
          />
          <Field
            id="vc-region"
            label="State / region"
            value={f.region}
            onChange={(v) => onPatch({ region: v })}
          />
          <Field
            id="vc-postal"
            label="Postal code"
            value={f.postalCode}
            onChange={(v) => onPatch({ postalCode: v })}
          />
          <Field
            id="vc-country"
            label="Country"
            value={f.country}
            onChange={(v) => onPatch({ country: v })}
          />
        </div>
      );
    }
    default:
      return null;
  }
}

function Field({
  id,
  label,
  value,
  onChange,
  invalid,
  errorId,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  errorId?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        aria-invalid={invalid}
        aria-describedby={errorId}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
