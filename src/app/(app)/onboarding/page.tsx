import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listClients } from "@/features/clients/actions";
import { listCampaigns } from "@/features/campaigns/actions";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  let hasClient = false;
  let liveCount = 0;
  let hasScan = false;
  let hasReport = false;

  if (isSupabaseConfigured()) {
    try {
      const ctx = await requireWorkspace();
      const supabase = await createClient();
      const [clients, campaigns] = await Promise.all([
        listClients(),
        listCampaigns(),
      ]);
      hasClient = clients.ok && clients.data.length > 0;
      liveCount =
        campaigns.ok ? campaigns.data.filter((c) => c.status === "live").length : 0;

      const { count } = await supabase
        .from("scans")
        .select("*", { count: "exact", head: true })
        .eq("agency_id", ctx.agency.id)
        .limit(1);
      hasScan = (count ?? 0) > 0;

      const { count: reportCount } = await supabase
        .from("reports")
        .select("*", { count: "exact", head: true })
        .eq("agency_id", ctx.agency.id)
        .limit(1);
      hasReport = (reportCount ?? 0) > 0;
    } catch {
      // empty onboarding
    }
  }

  const steps = [
    {
      title: "Agency workspace",
      body: "Created at signup.",
      done: true,
      href: "/settings",
    },
    {
      title: "First client",
      body: "Add the brand you manage.",
      done: hasClient,
      href: "/clients/new",
    },
    {
      title: "Two live QR campaigns",
      body: `Create and set status to Live. (${liveCount}/2)`,
      done: liveCount >= 2,
      href: "/campaigns/new",
    },
    {
      title: "Test scan",
      body: "Open the campaign QR redirect URL on your phone.",
      done: hasScan,
      href: "/campaigns",
    },
    {
      title: "First report",
      body: "Generate a rule-based executive summary (Phase 4).",
      done: hasReport,
      href: "/reports",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Guided setup"
        description="Reach core value in under 10 minutes."
      />

      <div className="grid gap-3">
        {steps.map((step, index) => (
          <Card key={step.title}>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              {step.done ? (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  {index + 1}. {step.title}
                </CardTitle>
                <CardDescription>{step.body}</CardDescription>
              </div>
              {!step.done ? (
                <Button size="sm" variant="outline" render={<Link href={step.href} />}>
                  Continue
                </Button>
              ) : null}
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Tip: set a campaign to Live, then open its /r/… link to record a test scan.
          </p>
          <Button variant="outline" render={<Link href="/dashboard" />}>
            Go to dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
