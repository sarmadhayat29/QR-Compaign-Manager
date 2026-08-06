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

export default function HomePage() {
  return (
    <div className="relative min-h-screen vyru-atmosphere">
      <div className="pointer-events-none absolute inset-0 vyru-grid" aria-hidden />

      <SiteHeader />

      <main className="relative">
        <LandingHero />
        <LandingTemplates />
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
