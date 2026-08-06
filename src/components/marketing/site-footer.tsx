import Link from "next/link";
import { QrCode } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";

export function SiteFooter() {
  const accountsAvailable = isSupabaseConfigured();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-6 md:grid-cols-[1.35fr_1fr_1fr_1fr]">
        <div className="space-y-3 md:col-span-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-heading text-sm font-semibold tracking-tight"
          >
            <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
              <QrCode className="size-3.5" aria-hidden />
            </span>
            {APP_NAME}
          </Link>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Private QR codes generated in your browser. No ads, no account, no
            watermark — just create and download.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Product
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link
                href="/template/custom"
                className="transition-colors hover:text-foreground"
              >
                Create a QR
              </Link>
            </li>
            <li>
              <Link href="/#templates" className="transition-colors hover:text-foreground">
                Marketplace
              </Link>
            </li>
            <li>
              <Link href="/#features" className="transition-colors hover:text-foreground">
                Features
              </Link>
            </li>
            <li>
              <Link href="/#assistant" className="transition-colors hover:text-foreground">
                Assistant
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Learn
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <a href="#how" className="transition-colors hover:text-foreground">
                How it works
              </a>
            </li>
            <li>
              <a href="#testimonials" className="transition-colors hover:text-foreground">
                Stories
              </a>
            </li>
            <li>
              <a href="#faq" className="transition-colors hover:text-foreground">
                FAQ
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Account
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {accountsAvailable ? (
              <>
                <li>
                  <Link
                    href="/my-qr"
                    className="transition-colors hover:text-foreground"
                  >
                    Your QR library
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="transition-colors hover:text-foreground"
                  >
                    Sign in
                  </Link>
                </li>
              </>
            ) : (
              <li className="max-w-[16rem] text-pretty">
                Accounts and the saved QR library are optional — enabled once
                Supabase is connected.
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {year} {APP_NAME}. Static generation stays on-device.
          </p>
          <p className="text-pretty">
            Built for speed and clarity — not ad inventory.
          </p>
        </div>
      </div>
    </footer>
  );
}
