import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MARKETPLACE_TEMPLATES,
  templateHref,
  type MarketplaceTemplate,
} from "@/features/generator/marketplace";
import { QR_CONTENT_TYPE_LABELS } from "@/features/generator/types";

export function LandingTemplates() {
  return (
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
              Browse industry templates like a gallery — pick one to open a
              dedicated creation page with the right QR type ready to go.
            </p>
          </div>
          <p className="text-sm text-muted-foreground reveal-on-scroll sm:pb-1">
            {MARKETPLACE_TEMPLATES.length} templates
          </p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {MARKETPLACE_TEMPLATES.map((template) => (
            <li key={template.id} className="reveal-on-scroll">
              <TemplateCard template={template} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TemplateCard({ template }: { template: MarketplaceTemplate }) {
  const Icon = template.icon;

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
          <h3 className="font-heading text-base font-semibold tracking-tight">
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
                  <Badge
                    variant="outline"
                    className="h-5 rounded-md px-1.5 text-[0.65rem]"
                  >
                    {QR_CONTENT_TYPE_LABELS[type]}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>

          <Button
            className="w-full justify-between"
            nativeButton={false}
            render={
              <Link
                href={templateHref(
                  template.id,
                  template.recommendedTypes[0],
                )}
                aria-label={`Use the ${template.name} template`}
              />
            }
          >
            Use template
            <ArrowRight className="size-3.5 opacity-80" aria-hidden />
          </Button>
        </div>
      </div>
    </article>
  );
}
