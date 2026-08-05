"use client";

import { useEffect, useId, useState } from "react";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getMarketplaceTemplate,
  MARKETPLACE_TEMPLATES,
  openGeneratorWithType,
  type MarketplaceTemplate,
} from "@/features/generator/marketplace";
import {
  QR_CONTENT_TYPE_LABELS,
  type QrContentType,
} from "@/features/generator/types";
import { cn } from "@/lib/utils";

type WizardStep = "type" | "ready";

export function LandingTemplates() {
  const [active, setActive] = useState<MarketplaceTemplate | null>(null);
  const [step, setStep] = useState<WizardStep>("type");
  const [selectedType, setSelectedType] = useState<QrContentType | null>(null);

  function openWizard(template: MarketplaceTemplate) {
    setActive(template);
    setSelectedType(template.recommendedTypes[0] ?? null);
    setStep("type");
  }

  useEffect(() => {
    function onOpenTemplate(event: Event) {
      const id = (event as CustomEvent<unknown>).detail;
      if (typeof id !== "string") return;
      const template = getMarketplaceTemplate(id);
      if (template) openWizard(template);
    }
    window.addEventListener("vyru:open-template", onOpenTemplate);
    return () => window.removeEventListener("vyru:open-template", onOpenTemplate);
  }, []);

  function closeWizard(open: boolean) {
    if (!open) {
      setActive(null);
      setStep("type");
      setSelectedType(null);
    }
  }

  function continueToReady() {
    if (!selectedType) return;
    setStep("ready");
  }

  function startCreating() {
    if (!active || !selectedType) return;
    openGeneratorWithType(selectedType, active.id);
    closeWizard(false);
  }

  return (
    <>
      <section
        id="templates"
        className="scroll-mt-20 border-t border-border/80 py-20 md:py-24"
        aria-labelledby="templates-heading"
      >
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl reveal-on-scroll">
              <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
                Template marketplace
              </p>
              <h2
                id="templates-heading"
                className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                Start from a use case
              </h2>
              <p className="mt-3 text-muted-foreground text-pretty">
                Browse industry templates like a gallery — pick one, choose a
                recommended QR type, then create in the generator.
              </p>
            </div>
            <p className="text-sm text-muted-foreground reveal-on-scroll sm:pb-1">
              {MARKETPLACE_TEMPLATES.length} templates
            </p>
          </div>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {MARKETPLACE_TEMPLATES.map((template) => (
              <li key={template.id} className="reveal-on-scroll">
                <TemplateCard
                  template={template}
                  onSelect={() => openWizard(template)}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TemplateWizard
        template={active}
        open={active !== null}
        onOpenChange={closeWizard}
        step={step}
        selectedType={selectedType}
        onSelectType={setSelectedType}
        onBack={() => setStep("type")}
        onContinue={continueToReady}
        onStart={startCreating}
      />
    </>
  );
}

function TemplateCard({
  template,
  onSelect,
}: {
  template: MarketplaceTemplate;
  onSelect: () => void;
}) {
  const Icon = template.icon;
  const titleId = useId();

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card/70 transition-[border-color,transform,background-color] duration-200 hover:border-brand/35 hover:bg-card focus-within:border-brand/40 dark:bg-card/50">
      <div
        className="relative flex h-28 items-center justify-center border-b border-border/70"
        style={{
          background: `linear-gradient(160deg, color-mix(in srgb, ${template.accent} 22%, transparent), color-mix(in srgb, ${template.accent} 6%, var(--card)))`,
        }}
        aria-hidden
      >
        <span
          className="flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-background/85 text-foreground shadow-[0_8px_24px_-16px_rgb(18_24_22_/_0.5)] backdrop-blur-sm transition-transform duration-200 group-hover:scale-[1.04]"
          style={{ color: template.accent }}
        >
          <Icon className="size-7" strokeWidth={1.75} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3
            id={titleId}
            className="font-heading text-base font-semibold tracking-tight"
          >
            {template.name}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            {template.description}
          </p>
        </div>

        <div className="mt-auto space-y-3">
          <div>
            <p className="text-[0.65rem] font-medium tracking-wide text-muted-foreground uppercase">
              Recommended
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-1">
              {template.recommendedTypes.map((type) => (
                <li key={type}>
                  <Badge variant="outline" className="h-5 rounded-md px-1.5 text-[0.65rem]">
                    {QR_CONTENT_TYPE_LABELS[type]}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>

          <Button
            type="button"
            className="w-full justify-between"
            onClick={onSelect}
            aria-labelledby={titleId}
          >
            Use template
            <ArrowRight className="size-3.5 opacity-80" aria-hidden />
          </Button>
        </div>
      </div>
    </article>
  );
}

function TemplateWizard({
  template,
  open,
  onOpenChange,
  step,
  selectedType,
  onSelectType,
  onBack,
  onContinue,
  onStart,
}: {
  template: MarketplaceTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  step: WizardStep;
  selectedType: QrContentType | null;
  onSelectType: (type: QrContentType) => void;
  onBack: () => void;
  onContinue: () => void;
  onStart: () => void;
}) {
  if (!template) return null;

  const Icon = template.icon;
  const tip =
    selectedType && template.tips[selectedType]
      ? template.tips[selectedType]
      : "Fill in the fields in the generator — the preview updates as you type.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-0 overflow-hidden p-0 sm:max-w-lg"
        showCloseButton
      >
        <div
          className="flex items-center gap-3 border-b border-border px-5 py-4"
          style={{
            background: `linear-gradient(120deg, color-mix(in srgb, ${template.accent} 14%, transparent), transparent)`,
          }}
        >
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background/90"
            style={{ color: template.accent }}
            aria-hidden
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <DialogHeader className="gap-1 text-left">
            <DialogTitle className="text-lg">{template.name} template</DialogTitle>
            <DialogDescription className="text-pretty">
              {step === "type"
                ? "Choose a recommended QR type to continue."
                : "You’re ready — open the generator with this setup."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-5 py-4">
          <ol className="mb-4 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <li
              className={cn(
                "flex items-center gap-1.5",
                step === "type" && "text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-[0.65rem]",
                  step === "type"
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-muted",
                )}
              >
                1
              </span>
              QR type
            </li>
            <li className="h-px flex-1 bg-border" aria-hidden />
            <li
              className={cn(
                "flex items-center gap-1.5",
                step === "ready" && "text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-[0.65rem]",
                  step === "ready"
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-muted",
                )}
              >
                2
              </span>
              Create
            </li>
          </ol>

          {step === "type" ? (
            <fieldset>
              <legend className="sr-only">Recommended QR types</legend>
              <ul className="grid gap-2 sm:grid-cols-2">
                {template.recommendedTypes.map((type) => {
                  const selected = selectedType === type;
                  return (
                    <li key={type}>
                      <button
                        type="button"
                        onClick={() => onSelectType(type)}
                        aria-pressed={selected}
                        className={cn(
                          "flex w-full items-start gap-2.5 rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? "border-brand bg-brand/8"
                            : "border-border bg-background hover:bg-muted/50",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                            selected
                              ? "border-brand bg-brand text-brand-foreground"
                              : "border-muted-foreground/40",
                          )}
                          aria-hidden
                        >
                          {selected ? <Check className="size-2.5" /> : null}
                        </span>
                        <span>
                          <span className="block text-sm font-medium">
                            {QR_CONTENT_TYPE_LABELS[type]}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {template.tips[type] ??
                              `Create a ${QR_CONTENT_TYPE_LABELS[type]} QR for ${template.name.toLowerCase()}.`}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ) : (
            <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-sm font-medium">
                {QR_CONTENT_TYPE_LABELS[selectedType!]} · {template.name}
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                {tip}
              </p>
              <p className="text-xs text-muted-foreground">
                The generator opens on the Information step with this type
                selected. Your content is kept as you move through Customize,
                Preview, and Download.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          {step === "ready" ? (
            <Button type="button" variant="ghost" onClick={onBack}>
              <ChevronLeft className="size-3.5" aria-hidden />
              Back
            </Button>
          ) : (
            <span className="hidden sm:block" />
          )}
          {step === "type" ? (
            <Button
              type="button"
              disabled={!selectedType}
              onClick={onContinue}
              className="cta-glow"
            >
              Continue
              <ArrowRight className="size-3.5 opacity-80" aria-hidden />
            </Button>
          ) : (
            <Button type="button" onClick={onStart} className="cta-glow">
              Open generator
              <ArrowRight className="size-3.5 opacity-80" aria-hidden />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
