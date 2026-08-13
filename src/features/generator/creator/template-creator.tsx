"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "framer-motion";
import { toast } from "sonner";
import type { QrErrorCorrectionLevel } from "@/lib/qr";
import { composeQrPng, composeQrSvg } from "../compose";
import {
  downloadDataUrl,
  downloadQrPdf,
  downloadSvgString,
  slugFilename,
} from "../download";
import {
  clearQrHistory,
  historyLabel,
  loadQrHistory,
  pushQrHistory,
  type QrHistoryEntry,
} from "../history";
import { buildQrPayload } from "../payload";
import {
  DEFAULT_QR_STYLE,
  emptyFieldsFor,
  normalizeQrStyle,
  type QrContentType,
  type QrFieldMap,
  type QrStyleOptions,
} from "../types";
import { LivePreviewCard } from "./live-preview-card";
import { QrPreview } from "./qr-preview";
import { useQrPreview } from "./use-qr-preview";
import {
  WizardNav,
  WizardProgress,
  type WizardStepId,
} from "./wizard";
import { StepInformation } from "./steps/step-information";
import { StepCustomize } from "./steps/step-customize";
import { StepReview } from "./steps/step-review";
import { StepDownload, type BusyAction } from "./steps/step-download";
import type { SavedQrCode } from "@/features/library/types";
import { encodedQrPayload, type QrKind } from "@/lib/qr";
import { randomShortCode } from "@/lib/slug";

interface TemplateCreatorProps {
  initialType: QrContentType;
  templateName?: string | null;
  tips?: Partial<Record<QrContentType, string>>;
}

const stepVariants = {
  enter: (dir: "forward" | "back") => ({
    opacity: 0,
    x: dir === "forward" ? 24 : -24,
  }),
  center: { opacity: 1, x: 0 },
  exit: (dir: "forward" | "back") => ({
    opacity: 0,
    x: dir === "forward" ? -24 : 24,
  }),
};

export function TemplateCreator({
  initialType,
  templateName,
  tips,
}: TemplateCreatorProps) {
  const [step, setStep] = useState<WizardStepId>(1);
  const [stepDirection, setStepDirection] = useState<"forward" | "back">(
    "forward",
  );
  const [infoAttempted, setInfoAttempted] = useState(false);
  const [type, setType] = useState<QrContentType>(initialType);
  const [fields, setFields] = useState<QrFieldMap[QrContentType]>(
    emptyFieldsFor(initialType),
  );
  const [style, setStyle] = useState<QrStyleOptions>(DEFAULT_QR_STYLE);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [history, setHistory] = useState<QrHistoryEntry[]>([]);
  const [qrKind, setQrKind] = useState<QrKind>("static");
  const [shortCode, setShortCode] = useState<string | null>(null);
  const [savedDynamic, setSavedDynamic] = useState<SavedQrCode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stepPanelRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const uid = useId();

  useEffect(() => {
    // Read localStorage after mount to keep server and client markup identical.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loadQrHistory());
  }, []);

  const payload = buildQrPayload(type, fields as never);
  const destinationContent = payload.content;
  const validationError = payload.error;
  const encoded = encodedQrPayload(qrKind, destinationContent, shortCode);
  const content =
    qrKind === "dynamic" && savedDynamic?.payload
      ? savedDynamic.payload
      : qrKind === "dynamic" && !destinationContent
        ? ""
        : encoded;
  const infoValid = Boolean(destinationContent && !validationError);

  const { previewUrl, pending, error: generateError } = useQrPreview(
    content,
    validationError,
    style,
    logoDataUrl,
  );

  const canExport = Boolean(content && !validationError && previewUrl);

  // Move focus to the active step panel on change (skip initial mount).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    stepPanelRef.current?.focus();
  }, [step]);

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
        toast.error(validationError ?? "Fill in the required fields to continue.");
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
    if (next !== "url") {
      setQrKind("static");
    }
  }

  function handleQrKindChange(next: QrKind) {
    if (next === "dynamic") {
      setQrKind("dynamic");
      setShortCode((prev) => prev ?? randomShortCode(8));
      return;
    }
    setQrKind("static");
  }

  function handleDynamicSaved(item: SavedQrCode) {
    setSavedDynamic(item);
    if (item.short_code) setShortCode(item.short_code);
  }

  function patchFields<T extends QrContentType>(patch: Partial<QrFieldMap[T]>) {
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

  function resetDesigner() {
    setStyle(DEFAULT_QR_STYLE);
    setLogoDataUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.message("Design reset to defaults");
  }

  function onLogoSelected(file: File | undefined) {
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
      (style.errorCorrectionLevel === "L" || style.errorCorrectionLevel === "M")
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
        label: historyLabel(type, destinationContent || content),
      }),
    );
  }

  function assertDynamicDownloadReady(): boolean {
    if (qrKind !== "dynamic") return true;
    if (!savedDynamic?.id) {
      toast.error("Save this dynamic QR first so the download encodes the Vyru redirect.");
      return false;
    }
    if (!/\/r\/[a-z0-9]+/i.test(content)) {
      toast.error("This preview is not encoding the Vyru redirect yet. Save again, then download.");
      return false;
    }
    return true;
  }

  async function handleDownloadPng() {
    if (!assertDynamicDownloadReady()) return;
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
    if (!assertDynamicDownloadReady()) return;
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
    if (!assertDynamicDownloadReady()) return;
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
    if (entry.type !== "url") setQrKind("static");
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
      toast.success(qrKind === "dynamic" ? "Vyru link copied" : "Content copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  const errorId = `${uid}-error`;
  const headingId = `${uid}-step-${step}-title`;
  const payloadError = validationError;
  const statusMessage =
    payloadError ??
    generateError ??
    (pending && content ? "Updating preview…" : null);
  const emptyHint =
    type === "url" && qrKind === "dynamic"
      ? "Enter a website URL. The QR will encode a permanent Vyru link."
      : type === "url"
        ? "Enter a website URL to see a live preview."
        : "Fill in the fields to see a live preview.";
  const showInfoError = infoAttempted && Boolean(payloadError || !content);
  const nextLabel = step === 3 ? "Continue to download" : "Next";
  const nextDisabled =
    (step === 1 && infoAttempted && !infoValid) ||
    (step === 3 && !canExport && Boolean(content));

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-5xl space-y-6 pb-28 sm:pb-4">
        <WizardProgress
          step={step}
          canReachStep={canReachStep}
          onStepClick={handleStepClick}
        />

        <LayoutGroup>
          {step <= 3 ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(300px,0.95fr)] lg:gap-10">
              <aside
                className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-20 lg:self-start"
                aria-label="Live QR preview"
              >
                <LivePreviewCard
                  previewUrl={previewUrl}
                  pending={pending}
                  canExport={canExport}
                  styleSize={style.size}
                  content={content}
                  statusMessage={statusMessage}
                  emptyHint={emptyHint}
                  hasError={Boolean(generateError || payloadError)}
                  qrKind={qrKind}
                />
              </aside>

              <div className="order-2 min-w-0 space-y-5 lg:order-1">
                <AnimatePresence mode="wait" custom={stepDirection}>
                  <motion.div
                    key={step}
                    ref={stepPanelRef}
                    tabIndex={-1}
                    custom={stepDirection}
                    variants={stepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="outline-none"
                  >
                    {step === 1 ? (
                      <StepInformation
                        headingId={headingId}
                        type={type}
                        fields={fields}
                        onSwitchType={switchType}
                        onPatchFields={patchFields}
                        showInfoError={showInfoError}
                        payloadError={payloadError}
                        errorId={errorId}
                        tip={tips?.[type]}
                        history={history}
                        onRestore={restoreHistory}
                        onClearHistory={() => {
                          clearQrHistory();
                          setHistory([]);
                        }}
                        qrKind={qrKind}
                        onQrKindChange={handleQrKindChange}
                      />
                    ) : null}
                    {step === 2 ? (
                      <StepCustomize
                        headingId={headingId}
                        style={style}
                        logoDataUrl={logoDataUrl}
                        fileInputRef={fileInputRef}
                        onUpdateStyle={updateStyle}
                        onPatchStyle={patchStyle}
                        onLogoSelected={onLogoSelected}
                        onClearLogo={() => {
                          setLogoDataUrl(null);
                          if (fileInputRef.current)
                            fileInputRef.current.value = "";
                        }}
                        onReset={resetDesigner}
                      />
                    ) : null}
                    {step === 3 ? (
                      <StepReview
                        headingId={headingId}
                        type={type}
                        content={content}
                        style={style}
                        hasLogo={Boolean(logoDataUrl)}
                        qrKind={qrKind}
                        destinationUrl={
                          qrKind === "dynamic" ? destinationContent : null
                        }
                      />
                    ) : null}
                  </motion.div>
                </AnimatePresence>

                <WizardNav
                  step={step}
                  onBack={handleBack}
                  onNext={handleNext}
                  nextLabel={nextLabel}
                  nextDisabled={nextDisabled}
                  className="hidden sm:flex"
                />
              </div>
            </div>
          ) : (
            <div
              ref={stepPanelRef}
              tabIndex={-1}
              className="mx-auto flex max-w-2xl flex-col items-center gap-6 outline-none"
            >
              <QrPreview
                previewUrl={previewUrl}
                pending={pending}
                statusMessage={statusMessage}
                emptyHint={emptyHint}
                hasError={Boolean(generateError || payloadError)}
                className="max-w-[min(100%,300px)]"
              />
              <StepDownload
                headingId={headingId}
                type={type}
                fields={fields}
                style={style}
                content={content}
                previewUrl={previewUrl}
                canExport={canExport}
                busyAction={busyAction}
                copied={copied}
                onDownloadPng={() => void handleDownloadPng()}
                onDownloadSvg={() => void handleDownloadSvg()}
                onDownloadPdf={() => void handleDownloadPdf()}
                onCopy={() => void handleCopy()}
                qrKind={qrKind}
                shortCode={shortCode}
                savedId={savedDynamic?.id ?? null}
                onSaved={handleDynamicSaved}
              />
              <WizardNav
                step={step}
                onBack={handleBack}
                onNext={handleNext}
                className="hidden w-full sm:flex"
              />
            </div>
          )}
        </LayoutGroup>
      </div>

      {/* Mobile sticky nav */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur supports-backdrop-filter:bg-background/80 sm:hidden">
        <WizardNav
          step={step}
          onBack={handleBack}
          onNext={handleNext}
          nextLabel={nextLabel}
          nextDisabled={nextDisabled}
          className="mx-auto max-w-5xl"
        />
      </div>

      {templateName ? (
        <span className="sr-only">Creating from the {templateName} template.</span>
      ) : null}
    </MotionConfig>
  );
}
