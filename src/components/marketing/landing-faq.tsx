"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: `Is ${"{name}"} really free?`,
    a: "Yes. The static generator is free to use with no account, no watermark, and no ads. Optional Campaign Manager features under /dashboard require your own Supabase project when you enable them.",
  },
  {
    q: "Does my content leave my device?",
    a: `Static QR payloads are encoded in your browser. Nothing you type for a static code is uploaded to a ${"{name}"} server for generation.`,
  },
  {
    q: "Which formats can I download?",
    a: "PNG for everyday use, SVG for print and vector workflows, and PDF for documents. You can also copy the encoded payload as text.",
  },
  {
    q: "Do codes expire?",
    a: `Static codes encode the content you provide. They do not expire or stop working because of a ${"{name}"} subscription — they are files you own.`,
  },
  {
    q: "Can I add a logo?",
    a: `Yes. Upload a simple mark and ${"{name}"} raises error correction automatically so scans stay reliable.`,
  },
  {
    q: "What is the QR Assistant?",
    a: `The QR Assistant asks about your business, goals, and channels, then recommends QR types (like Menu, WhatsApp, or Google Review) with a clear why. It uses a rule engine today and is built to plug in a real LLM later. You can still pick templates or types manually.`,
  },
] as const;

function withName(text: string, name: string) {
  return text.replaceAll("{name}", name);
}

export function LandingFaq() {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 py-20 md:py-24" aria-labelledby="faq-heading">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
        <div className="max-w-xl">
          <h2
            id="faq-heading"
            className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            FAQ
          </h2>
          <p className="mt-3 text-muted-foreground text-pretty">
            Straight answers about privacy, downloads, and how {APP_NAME} works.
          </p>
        </div>

        <div className="mt-10 divide-y divide-border border-y border-border">
          {FAQS.map((item, index) => {
            const isOpen = open === index;
            const panelId = `${baseId}-panel-${index}`;
            const buttonId = `${baseId}-button-${index}`;
            const question = withName(item.q, APP_NAME);
            return (
              <div key={item.q}>
                <h3>
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium tracking-tight transition-colors hover:text-brand"
                  >
                    {question}
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180",
                      )}
                      aria-hidden
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="pb-4 text-sm leading-relaxed text-muted-foreground text-pretty"
                >
                  {withName(item.a, APP_NAME)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
