import Link from "next/link";
import {
  Bot,
  Download,
  Lock,
  Palette,
  Shield,
  Smartphone,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssistantChat } from "@/features/assistant/assistant-chat";
import { APP_NAME } from "@/lib/constants";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Live preview",
    body: "Every keystroke updates the live preview across the wizard. Style and content stay in sync.",
  },
  {
    icon: Lock,
    title: "Private by default",
    body: "Static payloads encode on-device. Your content is not sent to a server to generate a code.",
  },
  {
    icon: Palette,
    title: "Print-ready style",
    body: "Colors, quiet zone, size, error correction, and an optional logo — tuned for scanning.",
  },
  {
    icon: Download,
    title: "PNG, SVG, and PDF",
    body: "Export for screens, vector print, or documents in one click. Copy the payload when you need it.",
  },
  {
    icon: Shield,
    title: "No ads, no watermark",
    body: "The work surface stays clear. Download when you are ready — nothing sits between you and the file.",
  },
  {
    icon: Smartphone,
    title: "Built for mobile",
    body: "Sticky export actions on small screens so you can finish a code without hunting for buttons.",
  },
] as const;

const STEPS = [
  {
    n: "01",
    title: "Pick a template",
    body: "Browse use cases like Restaurant or Event — each opens a dedicated creation page with the right QR type ready.",
  },
  {
    n: "02",
    title: "Information → Customize → Review",
    body: "Enter content, style the code, and review it. Content and style stay saved between steps.",
  },
  {
    n: "03",
    title: "Download",
    body: "Export PNG, SVG, or PDF. The file is yours — static codes do not expire with a plan.",
  },
] as const;

const TESTIMONIALS = [
  {
    quote:
      "I needed a Wi‑Fi QR for a client event in two minutes. No signup wall, no watermark — just a clean PNG.",
    name: "Maya R.",
    role: "Freelance brand designer",
  },
  {
    quote:
      "We print hundreds of codes a quarter. Local generation means sensitive URLs never leave the laptop.",
    name: "Jordan K.",
    role: "Ops lead, field marketing",
  },
  {
    quote:
      "The live preview and quiet-zone controls saved us from unscannable posters. Simple, serious tool.",
    name: "Priya S.",
    role: "In-house creative",
  },
] as const;

export function LandingFeatures() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-t border-border py-20 md:py-24"
      aria-labelledby="features-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="max-w-xl reveal-on-scroll">
          <h2
            id="features-heading"
            className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Built for the download, not the detour
          </h2>
          <p className="mt-3 text-muted-foreground text-pretty">
            {APP_NAME} keeps generation fast and quiet — one surface from content
            to file.
          </p>
        </div>

        <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="space-y-3 reveal-on-scroll">
              <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <feature.icon className="size-4" aria-hidden />
              </span>
              <h3 className="font-heading text-lg font-semibold tracking-tight">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                {feature.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LandingAssistant() {
  return (
    <section
      id="assistant"
      className="scroll-mt-20 border-t border-border py-20 md:py-24"
      aria-labelledby="assistant-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-14">
          <div className="reveal-on-scroll lg:sticky lg:top-24">
            <p className="mb-3 text-[13px] font-medium tracking-[0.14em] text-brand uppercase">
              QR Strategy Assistant
            </p>
            <h2
              id="assistant-heading"
              className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Don’t pick a QR type — answer a few questions
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground text-pretty">
              A conversational guide recommends Menu, WhatsApp, Review, Wi‑Fi,
              and more — with a clear why for each. Powered by a rule engine
              today, designed to connect to real AI providers later.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                {
                  icon: Bot,
                  title: "Conversational",
                  body: "Business type, desired action, goals, location, reviews, WhatsApp.",
                },
                {
                  icon: Sparkles,
                  title: "Explainable picks",
                  body: "Every recommendation includes why it fits your answers.",
                },
                {
                  icon: Workflow,
                  title: "One tap to create",
                  body: "Jump straight into a dedicated creation page with the right type selected.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand">
                    <item.icon className="size-3.5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-heading text-sm font-semibold tracking-tight">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted-foreground text-pretty">
                      {item.body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="reveal-on-scroll">
            <AssistantChat />
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingHowItWorks() {
  return (
    <section
      id="how"
      className="scroll-mt-20 border-t border-border py-20 md:py-24"
      aria-labelledby="how-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="max-w-xl reveal-on-scroll">
          <h2
            id="how-heading"
            className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            How it works
          </h2>
          <p className="mt-3 text-muted-foreground text-pretty">
            Template → wizard → download. Zero account gate.
          </p>
        </div>

        <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
          {STEPS.map((step) => (
            <li key={step.n} className="relative space-y-3 md:pr-4 reveal-on-scroll">
              <span className="font-heading text-sm font-semibold tracking-[0.16em] text-brand">
                {step.n}
              </span>
              <h3 className="font-heading text-xl font-semibold tracking-tight">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LandingTestimonials() {
  return (
    <section
      id="testimonials"
      className="scroll-mt-20 border-t border-border py-20 md:py-24"
      aria-labelledby="testimonials-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="max-w-xl reveal-on-scroll">
          <h2
            id="testimonials-heading"
            className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Loved for getting out of the way
          </h2>
          <p className="mt-3 text-muted-foreground text-pretty">
            From freelancers to field teams — people who just need a scannable
            file.
          </p>
        </div>

        <ul className="mt-12 grid gap-8 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <li key={item.name} className="reveal-on-scroll">
              <blockquote className="flex h-full flex-col">
                <p className="flex-1 text-[15px] leading-relaxed text-foreground/90 text-pretty">
                  “{item.quote}”
                </p>
                <footer className="mt-6 border-t border-border pt-4">
                  <cite className="not-italic">
                    <span className="block font-heading text-sm font-semibold tracking-tight">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.role}
                    </span>
                  </cite>
                </footer>
              </blockquote>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LandingCta() {
  return (
    <section
      className="border-t border-border py-20 md:py-24"
      aria-labelledby="cta-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-foreground px-6 py-12 text-background sm:px-10 md:px-14 md:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 18% 0%, color-mix(in srgb, #3ecf8e 40%, transparent), transparent 50%), radial-gradient(ellipse at 90% 100%, color-mix(in srgb, #1b7a4e 35%, transparent), transparent 45%)",
            }}
            aria-hidden
          />
          <div className="relative max-w-xl">
            <h2
              id="cta-heading"
              className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Ready when you are
            </h2>
            <p className="mt-3 text-background/70 text-pretty">
              Pick a template, encode what you need, and download — no signup
              wall between you and a scannable code.
            </p>
            <div className="mt-8">
              <Button
                size="lg"
                className="cta-glow bg-background text-foreground hover:bg-background/90"
                nativeButton={false} render={<Link href="/template/custom" />}
              >
                Create a QR code
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
