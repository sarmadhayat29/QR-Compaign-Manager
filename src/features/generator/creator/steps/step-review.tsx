"use client";

import { BarChart3, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { StepIntro } from "../wizard";
import {
  QR_CONTENT_TYPE_LABELS,
  type QrContentType,
  type QrStyleOptions,
} from "../../types";

interface StepReviewProps {
  headingId: string;
  type: QrContentType;
  content: string;
  style: QrStyleOptions;
  hasLogo: boolean;
}

export function StepReview({
  headingId,
  type,
  content,
  style,
  hasLogo,
}: StepReviewProps) {
  const eccLabel: Record<string, string> = {
    L: "L · ~7%",
    M: "M · ~15%",
    Q: "Q · ~25%",
    H: "H · ~30%",
  };

  const summary: { label: string; value: string }[] = [
    { label: "Type", value: QR_CONTENT_TYPE_LABELS[type] },
    { label: "Export size", value: `${style.size} × ${style.size} px` },
    {
      label: "Error correction",
      value: eccLabel[style.errorCorrectionLevel] ?? style.errorCorrectionLevel,
    },
    { label: "Logo", value: hasLogo ? "Added" : "None" },
  ];

  const checks = [
    {
      icon: CheckCircle2,
      title: "Encoded and scannable",
      body: "Your content is valid and rendered with a safe quiet zone.",
    },
    {
      icon: ShieldCheck,
      title: "Generated privately",
      body: "This static code is created in your browser — nothing is uploaded.",
    },
  ];

  return (
    <section className="space-y-5" aria-labelledby={headingId}>
      <StepIntro
        id={headingId}
        title="Review"
        description="Confirm the details before you export. Jump back to any step — your content and style stay saved."
      />

      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card/70 p-4 vyru-shadow sm:p-5">
        {summary.map((row) => (
          <div key={row.label}>
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd className="mt-0.5 font-medium">{row.value}</dd>
          </div>
        ))}
        <div className="col-span-2">
          <dt className="text-xs text-muted-foreground">Encoded payload</dt>
          <dd className="mt-0.5 break-all font-mono text-xs leading-relaxed text-muted-foreground">
            {content || "—"}
          </dd>
        </div>
      </dl>

      <ul className="grid gap-3 sm:grid-cols-2">
        {checks.map((check) => (
          <li
            key={check.title}
            className="flex gap-3 rounded-xl border border-border bg-card/50 p-3.5"
          >
            <check.icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <div>
              <p className="text-sm font-medium">{check.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground text-pretty">
                {check.body}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <BarChart3 className="size-3.5" aria-hidden />
          </span>
          <p className="text-sm font-medium">Track and edit later</p>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
            Coming soon
          </span>
        </div>
        <p className="mt-2 flex items-start gap-2 text-xs text-muted-foreground text-pretty">
          <RefreshCw className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Dynamic QR codes will let you change the destination after printing and
          see scan analytics — without reprinting this code.
        </p>
      </div>
    </section>
  );
}
