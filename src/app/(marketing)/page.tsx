import Link from "next/link";
import { Activity, BarChart3, ShieldCheck, FileText, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,_rgba(24,24,27,0.08),_transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(250,250,250,0.06),_transparent_55%)]" />

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
            <Activity className="size-4" />
          </span>
          {APP_NAME}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="sm" render={<Link href="/login" />}>
            Sign in
          </Button>
          <Button size="sm" render={<Link href="/signup" />}>
            Start free
          </Button>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-24 pt-10 md:pt-16">
        <div className="max-w-3xl">
          <p className="mb-3 text-sm font-medium text-muted-foreground">
            Built for marketing agencies
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {APP_NAME}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground text-pretty">
            {APP_TAGLINE}. Manage clients, monitor campaign health, and generate
            professional reports—without Bitly + Sheets + screenshots.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" render={<Link href="/signup" />}>
              Create agency workspace
              <ArrowRight data-icon="inline-end" />
            </Button>
            <Button variant="outline" size="lg" render={<Link href="/login" />}>
              Sign in
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Free plan · No credit card · Printed QR redirects never silently die
          </p>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: BarChart3,
              title: "Decision-ready analytics",
              body: "Unique scanners, week-over-week change, and top/low campaigns—not vanity charts.",
            },
            {
              icon: ShieldCheck,
              title: "Campaign health monitoring",
              body: "Catch 404s, SSL failures, and scan drops before your client does.",
            },
            {
              icon: FileText,
              title: "Client reports in minutes",
              body: "PDF + private share links with rule-based executive summaries and next actions.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-border bg-card/60 p-5 shadow-sm"
            >
              <item.icon className="mb-3 size-5 text-foreground" />
              <h2 className="text-sm font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
