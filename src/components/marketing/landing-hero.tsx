import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

/** Decorative QR matrix — static pattern with intentional module motion. */
function HeroQrPreview() {
  // Finder-ish corners + data modules for a recognizable QR silhouette
  const modules = [
    1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1,
    1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 1,
    1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1,
    1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1,
    1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1,
    1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1,
    1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0,
    1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0,
    0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1,
    1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1,
    0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1,
    1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1,
    1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1,
    1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1,
    1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1,
  ];

  return (
    <div
      className="relative mx-auto w-full max-w-[340px] sm:max-w-[380px] lg:max-w-none"
      aria-hidden
    >
      <div className="absolute -inset-8 rounded-[2rem] bg-[radial-gradient(circle_at_50%_40%,color-mix(in_srgb,var(--brand)_22%,transparent),transparent_68%)] animate-drift" />
      <div className="relative aspect-square overflow-hidden rounded-[1.35rem] border border-border/80 bg-card/90 p-5 shadow-[0_24px_80px_-32px_rgb(18_24_22_/_0.45)] backdrop-blur-sm dark:bg-card/80 sm:p-7">
        <div className="flex h-full items-center justify-center rounded-xl bg-white p-5 dark:bg-zinc-50 sm:p-6">
          <div
            className="grid aspect-square w-full max-w-[260px] grid-cols-[repeat(19,minmax(0,1fr))] gap-[2px] animate-qr-breathe sm:max-w-[280px]"
            style={{ color: "#121816" }}
          >
            {modules.map((on, i) => (
              <span
                key={i}
                className={
                  on
                    ? "rounded-[1px] bg-current animate-qr-module"
                    : "rounded-[1px] bg-transparent"
                }
                style={
                  on
                    ? { animationDelay: `${(i % 17) * 0.045}s` }
                    : undefined
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingHero() {
  return (
    <section
      className="relative overflow-hidden"
      aria-labelledby="hero-brand"
    >
      <div
        className="pointer-events-none absolute inset-0 vyru-hero-glow"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -top-32 left-[8%] size-[520px] rounded-full bg-brand/16 blur-3xl animate-drift dark:bg-brand/20"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-24 top-16 size-[420px] rounded-full bg-[#3f5c52]/12 blur-3xl animate-drift dark:bg-brand/12"
        aria-hidden
        style={{ animationDelay: "-8s" }}
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-14 pt-14 sm:px-6 md:gap-14 md:pb-20 md:pt-16 lg:min-h-[min(82vh,720px)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-24 lg:pt-20">
        <div className="max-w-xl animate-rise">
          <h1
            id="hero-brand"
            className="font-heading text-[clamp(3.1rem,9vw,5.75rem)] leading-[0.92] font-bold tracking-tight text-balance"
          >
            {APP_NAME}
          </h1>
          <p className="mt-5 font-heading text-xl font-semibold tracking-tight text-foreground/90 sm:text-2xl">
            Private QR codes, ready to download.
          </p>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
            {APP_TAGLINE} Encoded in your browser — no account, ads, or
            watermark.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3 animate-rise-delay">
            <Button
              size="lg"
              className="cta-glow"
              nativeButton={false}
              render={<a href="#templates" />}
            >
              Browse templates
              <ArrowDown className="size-4 opacity-80" aria-hidden />
            </Button>
            <a
              href="#features"
              className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              See why teams switch
            </a>
          </div>
        </div>

        <div className="animate-rise-delay-2 lg:justify-self-end lg:w-full lg:max-w-[420px]">
          <HeroQrPreview />
        </div>
      </div>
    </section>
  );
}
