"use client";

import { cn } from "@/lib/utils";

const PRINT_MOCKS = [
  {
    id: "business-card",
    label: "Business card",
    hint: "3.5 × 2 in",
    frameClass: "aspect-[3.5/2] max-w-[280px]",
    qrClass: "w-[28%]",
    placement: "items-center justify-end pr-[8%]",
  },
  {
    id: "flyer",
    label: "Flyer",
    hint: "Letter / A4",
    frameClass: "aspect-[8.5/11] max-w-[160px]",
    qrClass: "w-[34%]",
    placement: "items-end justify-center pb-[10%]",
  },
  {
    id: "poster",
    label: "Poster",
    hint: "Tabloid",
    frameClass: "aspect-[11/17] max-w-[140px]",
    qrClass: "w-[40%]",
    placement: "items-center justify-center",
  },
  {
    id: "sticker",
    label: "Sticker",
    hint: "Die-cut square",
    frameClass: "aspect-square max-w-[140px] rounded-[28%]",
    qrClass: "w-[62%]",
    placement: "items-center justify-center",
  },
] as const;

interface PrintPreviewsProps {
  previewUrl: string | null;
  pending?: boolean;
}

export function PrintPreviews({ previewUrl, pending }: PrintPreviewsProps) {
  return (
    <section className="space-y-3" aria-label="Print previews">
      <div>
        <h4 className="font-heading text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Print previews
        </h4>
        <p className="mt-1 text-xs text-muted-foreground">
          How your code sits on common print surfaces — updates with the live
          design.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {PRINT_MOCKS.map((mock) => (
          <li key={mock.id}>
            <article className="rounded-xl border border-border bg-muted/20 p-3">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h5 className="text-sm font-medium">{mock.label}</h5>
                <span className="text-[10px] text-muted-foreground">
                  {mock.hint}
                </span>
              </div>
              <div
                className={cn(
                  "relative mx-auto flex w-full overflow-hidden border border-border/80 bg-white shadow-[0_8px_24px_-18px_rgb(18_24_22_/_0.55)] dark:bg-zinc-50",
                  mock.frameClass,
                  mock.placement,
                )}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.07]"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg, #94a3b8 1px, transparent 1px), linear-gradient(#94a3b8 1px, transparent 1px)",
                    backgroundSize: "12px 12px",
                  }}
                  aria-hidden
                />
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt=""
                    className={cn(
                      "relative z-[1] rounded-sm bg-white object-contain shadow-sm transition-opacity duration-200",
                      mock.qrClass,
                      pending && "opacity-70",
                    )}
                  />
                ) : (
                  <div
                    className={cn(
                      "relative z-[1] flex aspect-square items-center justify-center rounded-sm border border-dashed border-border bg-muted/40 text-[9px] text-muted-foreground",
                      mock.qrClass,
                    )}
                  >
                    QR
                  </div>
                )}
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
