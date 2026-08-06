"use client";

import type { ReactNode, RefObject } from "react";
import { ImagePlus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { QrErrorCorrectionLevel } from "@/lib/qr";
import {
  QR_BODY_STYLES,
  QR_COLOR_PRESETS,
  QR_EYE_STYLES,
  QR_FRAME_STYLES,
  QR_GRADIENT_PRESETS,
  QR_MARGIN_PRESETS,
  QR_SIZE_PRESETS,
  type QrBackgroundStyle,
  type QrBodyStyle,
  type QrEyeStyle,
  type QrFrameStyle,
  type QrGradientDirection,
  type QrStyleOptions,
} from "./types";

interface DesignerPanelProps {
  headingId?: string;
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
}

function ChoiceGrid<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={value === opt.id}
            className={cn(
              "rounded-lg border px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              value === opt.id
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="size-8 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
          aria-label={label}
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-xs uppercase"
          aria-label={`${label} hex`}
        />
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-border/80 pb-5 last:border-b-0 last:pb-0">
      <h4 className="font-heading text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {title}
      </h4>
      {children}
    </section>
  );
}

export function DesignerPanel({
  headingId = "wizard-step-2-title",
  style,
  logoDataUrl,
  fileInputRef,
  onUpdateStyle,
  onPatchStyle,
  onLogoSelected,
  onClearLogo,
  onReset,
}: DesignerPanelProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id={headingId}
            className="font-heading text-xl font-semibold tracking-tight"
          >
            Customize
          </h2>
          <p className="mt-1 text-sm text-muted-foreground text-pretty">
            Colors, modules, eyes, frames, and print mockups — every change
            updates the live preview instantly.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0"
          onClick={onReset}
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      </div>

      <div className="max-h-[min(70vh,720px)] space-y-5 overflow-y-auto rounded-xl border border-border bg-card/70 p-4 vyru-shadow sm:p-5">
        <Section title="Colors">
          <div className="space-y-2">
            <Label>Presets</Label>
            <div className="flex flex-wrap gap-1.5">
              {QR_COLOR_PRESETS.map((preset) => {
                const active =
                  style.fgColor.toLowerCase() === preset.fgColor.toLowerCase() &&
                  style.bgColor.toLowerCase() === preset.bgColor.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onPatchStyle({
                        fgColor: preset.fgColor,
                        bgColor: preset.bgColor,
                        backgroundColor: preset.bgColor,
                        gradientDirection: "none",
                      })
                    }
                    className={cn(
                      "inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active
                        ? "border-foreground text-foreground"
                        : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span
                      className="flex size-3.5 overflow-hidden rounded-sm border border-border"
                      aria-hidden
                    >
                      <span
                        className="w-1/2"
                        style={{ backgroundColor: preset.fgColor }}
                      />
                      <span
                        className="w-1/2"
                        style={{ backgroundColor: preset.bgColor }}
                      />
                    </span>
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField
              id="fg"
              label="Foreground"
              value={style.fgColor}
              onChange={(v) => onUpdateStyle("fgColor", v)}
            />
            <ColorField
              id="module-bg"
              label="Module background"
              value={style.bgColor}
              onChange={(v) => onUpdateStyle("bgColor", v)}
            />
          </div>
        </Section>

        <Section title="Gradients">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateStyle("gradientDirection", "none")}
              className={cn(
                "rounded-md border px-2.5 py-1.5 text-xs font-medium",
                style.gradientDirection === "none"
                  ? "border-foreground text-foreground"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              Solid
            </button>
            {QR_GRADIENT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onPatchStyle({
                    fgColor: preset.from,
                    gradientColor: preset.to,
                    gradientDirection: preset.direction,
                  })
                }
                className="inline-flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <span
                  className="size-3.5 rounded-sm border border-border"
                  style={{
                    background: `linear-gradient(135deg, ${preset.from}, ${preset.to})`,
                  }}
                  aria-hidden
                />
                {preset.label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Direction</Label>
              <Select
                value={style.gradientDirection}
                onValueChange={(v) =>
                  onUpdateStyle(
                    "gradientDirection",
                    (v ?? "none") as QrGradientDirection,
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (solid)</SelectItem>
                  <SelectItem value="diagonal">Diagonal</SelectItem>
                  <SelectItem value="horizontal">Horizontal</SelectItem>
                  <SelectItem value="vertical">Vertical</SelectItem>
                  <SelectItem value="radial">Radial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <ColorField
              id="grad-to"
              label="Gradient end"
              value={style.gradientColor}
              onChange={(v) => onUpdateStyle("gradientColor", v)}
            />
          </div>
        </Section>

        <Section title="Eye styles">
          <ChoiceGrid
            label="Finder eyes"
            value={style.eyeStyle}
            options={QR_EYE_STYLES}
            onChange={(id) => onUpdateStyle("eyeStyle", id as QrEyeStyle)}
          />
        </Section>

        <Section title="Body styles">
          <ChoiceGrid
            label="Modules"
            value={style.bodyStyle}
            options={QR_BODY_STYLES}
            onChange={(id) => onUpdateStyle("bodyStyle", id as QrBodyStyle)}
          />
        </Section>

        <Section title="Frames">
          <ChoiceGrid
            label="Frame"
            value={style.frameStyle}
            options={QR_FRAME_STYLES}
            onChange={(id) => onUpdateStyle("frameStyle", id as QrFrameStyle)}
          />
          {style.frameStyle !== "none" ? (
            <ColorField
              id="frame-color"
              label="Frame color"
              value={style.frameColor}
              onChange={(v) => onUpdateStyle("frameColor", v)}
            />
          ) : null}
        </Section>

        <Section title="Logo upload">
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="qr-logo-upload"
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="sr-only"
              aria-label="Upload logo image for QR code center"
              onChange={(e) => onLogoSelected(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-controls="qr-logo-upload"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="size-3.5" />
              Upload logo
            </Button>
            {logoDataUrl ? (
              <Button type="button" variant="ghost" size="sm" onClick={onClearLogo}>
                <X className="size-3.5" />
                Remove
              </Button>
            ) : null}
            {logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoDataUrl}
                alt="Logo preview"
                className="size-8 rounded border border-border object-contain"
              />
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Simple marks scan best. Error correction rises automatically with a
            logo.
          </p>
        </Section>

        <Section title="Margin">
          <Select
            value={String(style.margin)}
            onValueChange={(v) => onUpdateStyle("margin", Number(v ?? 2))}
          >
            <SelectTrigger className="w-full sm:max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QR_MARGIN_PRESETS.map((m) => (
                <SelectItem key={m.value} value={String(m.value)}>
                  {m.label} ({m.value})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Section>

        <Section title="Error correction">
          <Select
            value={style.errorCorrectionLevel}
            onValueChange={(v) =>
              onUpdateStyle(
                "errorCorrectionLevel",
                (v ?? "M") as QrErrorCorrectionLevel,
              )
            }
          >
            <SelectTrigger className="w-full sm:max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="L">L — ~7%</SelectItem>
              <SelectItem value="M">M — ~15% (default)</SelectItem>
              <SelectItem value="Q">Q — ~25%</SelectItem>
              <SelectItem value="H">H — ~30% (best with logo)</SelectItem>
            </SelectContent>
          </Select>
        </Section>

        <Section title="Rounded corners">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="corner-radius">Corner radius</Label>
              <span className="font-mono text-xs text-muted-foreground">
                {style.cornerRadius}px
              </span>
            </div>
            <input
              id="corner-radius"
              type="range"
              min={0}
              max={64}
              step={2}
              value={style.cornerRadius}
              onChange={(e) =>
                onUpdateStyle("cornerRadius", Number(e.target.value))
              }
              className="w-full accent-[var(--brand)]"
            />
          </div>
        </Section>

        <Section title="Background">
          <div className="space-y-2">
            <Label>Style</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "solid", label: "Solid" },
                  { id: "gradient", label: "Gradient" },
                  { id: "transparent", label: "Clear" },
                ] as { id: QrBackgroundStyle; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateStyle("backgroundStyle", opt.id)}
                  aria-pressed={style.backgroundStyle === opt.id}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-xs font-medium",
                    style.backgroundStyle === opt.id
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          {style.backgroundStyle !== "transparent" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <ColorField
                id="bg-color"
                label="Background"
                value={style.backgroundColor}
                onChange={(v) => onUpdateStyle("backgroundColor", v)}
              />
              {style.backgroundStyle === "gradient" ? (
                <ColorField
                  id="bg-grad"
                  label="Background end"
                  value={style.backgroundGradientTo}
                  onChange={(v) => onUpdateStyle("backgroundGradientTo", v)}
                />
              ) : null}
            </div>
          ) : null}
        </Section>

        <Section title="Export size">
          <Select
            value={String(style.size)}
            onValueChange={(v) => onUpdateStyle("size", Number(v ?? 512))}
          >
            <SelectTrigger className="w-full sm:max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QR_SIZE_PRESETS.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s} × {s} px
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Section>
      </div>
    </div>
  );
}
