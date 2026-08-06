import Link from "next/link";
import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { APP_NAME } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/#templates", label: "Marketplace" },
  { href: "/#features", label: "Features" },
  { href: "/#assistant", label: "Assistant" },
  { href: "/#how", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function SiteHeader({ className }: { className?: string }) {
  const campaignsAvailable = isSupabaseConfigured();

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/70",
        className,
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-heading text-sm font-semibold tracking-tight"
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background shadow-sm">
            <QrCode className="size-3.5" aria-hidden />
          </span>
          <span className="text-[15px]">{APP_NAME}</span>
        </Link>

        <nav
          className="hidden items-center gap-0.5 lg:flex"
          aria-label="Page sections"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Button
            size="sm"
            className="hidden cta-glow sm:inline-flex"
            nativeButton={false} render={<Link href="/template/custom" />}
          >
            Create QR
          </Button>
          {campaignsAvailable ? (
            <>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/login" />}>
                Log in
              </Button>
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/signup" />}>
                Sign up
              </Button>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/dashboard" />}>
                Dashboard
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
