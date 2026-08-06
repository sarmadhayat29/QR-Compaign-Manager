"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const WIZARD_STEPS = [
  { id: 1, label: "Information", short: "Info" },
  { id: 2, label: "Customize", short: "Design" },
  { id: 3, label: "Review", short: "Review" },
  { id: 4, label: "Download", short: "Get" },
] as const;

export type WizardStepId = (typeof WIZARD_STEPS)[number]["id"];

export function StepIntro({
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
      <h2 id={id} className="font-heading text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground text-pretty">
        {description}
      </p>
    </div>
  );
}

export function WizardProgress({
  step,
  canReachStep,
  onStepClick,
}: {
  step: WizardStepId;
  canReachStep: (id: WizardStepId) => boolean;
  onStepClick: (id: WizardStepId) => void;
}) {
  return (
    <nav aria-label="Creation progress" className="w-full">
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
                      active && "border-brand bg-brand text-brand-foreground",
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

export function WizardNav({
  step,
  onBack,
  onNext,
  nextLabel = "Next",
  nextDisabled,
  className,
}: {
  step: WizardStepId;
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  className?: string;
}) {
  const isLast = step === 4;
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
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
          className="cta-glow min-w-32"
          onClick={onNext}
          disabled={nextDisabled}
        >
          {nextLabel}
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
