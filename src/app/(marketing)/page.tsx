import { QrGenerator } from "@/features/generator/qr-generator";
import { LandingFaq } from "@/components/marketing/landing-faq";
import { LandingHero } from "@/components/marketing/landing-hero";
import {
  LandingAssistant,
  LandingCta,
  LandingFeatures,
  LandingHowItWorks,
  LandingTestimonials,
} from "@/components/marketing/landing-sections";
import { LandingTemplates } from "@/components/marketing/landing-templates";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { APP_NAME } from "@/lib/constants";

export default function HomePage() {
  return (
    <div className="relative min-h-screen vyru-atmosphere">
      <div className="pointer-events-none absolute inset-0 vyru-grid" aria-hidden />

      <SiteHeader />

      <main className="relative">
        <LandingHero />

        <LandingTemplates />

        <section
          id="generator"
          className="scroll-mt-20 border-t border-border/80 bg-background/70 py-14 pb-28 backdrop-blur-[2px] md:py-16 md:pb-16"
          aria-labelledby="generator-heading"
        >
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
            <div className="mb-8 max-w-xl md:mb-10">
              <h2
                id="generator-heading"
                className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Create your QR
              </h2>
              <p className="mt-2 text-muted-foreground text-pretty">
                A guided wizard — Information, Designer, Preview, Download —
                with a live QR preview on every step. {APP_NAME} keeps your
                content as you move forward and back.
              </p>
            </div>
            <QrGenerator />
          </div>
        </section>
        <LandingFeatures />
        <LandingAssistant />
        <LandingHowItWorks />
        <LandingTestimonials />
        <LandingFaq />
        <LandingCta />
      </main>

      <SiteFooter />
    </div>
  );
}
