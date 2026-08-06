"use client";

import type { RefObject } from "react";
import { DesignerPanel } from "../../designer-panel";
import { PrintPreviews } from "../../print-previews";
import type { QrStyleOptions } from "../../types";

interface StepCustomizeProps {
  headingId: string;
  style: QrStyleOptions;
  logoDataUrl: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onUpdateStyle: <K extends keyof QrStyleOptions>(
    key: K,
    value: QrStyleOptions[K],
  ) => void;
  onPatchStyle: (patch: Partial<QrStyleOptions>) => void;
  onLogoSelected: (file: File | undefined) => void;
  onClearLogo: () => void;
  onReset: () => void;
  previewUrl: string | null;
  pending: boolean;
}

export function StepCustomize({
  headingId,
  style,
  logoDataUrl,
  fileInputRef,
  onUpdateStyle,
  onPatchStyle,
  onLogoSelected,
  onClearLogo,
  onReset,
  previewUrl,
  pending,
}: StepCustomizeProps) {
  return (
    <section className="space-y-5" aria-labelledby={headingId}>
      <DesignerPanel
        headingId={headingId}
        style={style}
        logoDataUrl={logoDataUrl}
        fileInputRef={fileInputRef}
        onUpdateStyle={onUpdateStyle}
        onPatchStyle={onPatchStyle}
        onLogoSelected={onLogoSelected}
        onClearLogo={onClearLogo}
        onReset={onReset}
      />
      <div className="lg:hidden">
        <PrintPreviews previewUrl={previewUrl} pending={pending} />
      </div>
    </section>
  );
}
