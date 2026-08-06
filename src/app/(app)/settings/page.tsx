import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLAN_LIMITS } from "@/lib/constants";
import { getOptionalWorkspace } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { CAMPAIGN_MANAGER_ENABLED } from "@/lib/features";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const free = PLAN_LIMITS.free;
  const workspace =
    CAMPAIGN_MANAGER_ENABLED && isSupabaseConfigured()
      ? await getOptionalWorkspace()
      : null;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Account preferences and your saved QR library."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account</CardTitle>
            <CardDescription>Your profile details.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/profile" />}>
              Edit profile
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">QR library</CardTitle>
            <CardDescription>
              Saved codes sync to your account. Public generation stays free
              without signing in.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/my-qr" />}>
              My QR Codes
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/favorites" />}>
              Favorites
            </Button>
          </CardContent>
        </Card>

        {CAMPAIGN_MANAGER_ENABLED ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {workspace ? "Agency workspace" : "Campaign Manager (optional)"}
              </CardTitle>
              <CardDescription>
                {workspace
                  ? `Connected as “${workspace.agency.name}”.`
                  : "Add a workspace for client campaigns, health checks, and reports."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              {workspace ? (
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" nativeButton={false} render={<Link href="/settings/team" />}>
                    Team
                  </Button>
                  <Button variant="outline" nativeButton={false} render={<Link href="/campaigns" />}>
                    Campaigns
                  </Button>
                </div>
              ) : (
                <Button variant="outline" nativeButton={false} render={<Link href="/onboarding" />}>
                  Set up workspace
                </Button>
              )}
              <div className="space-y-1 pt-2">
                <p className="text-xs font-medium text-foreground">
                  Free plan limits
                </p>
                <p>Client workspaces: {free.clients}</p>
                <p>Active campaigns: {free.campaigns}</p>
                <p>Team members: {free.members}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Trust policy</CardTitle>
            <CardDescription>Printed codes keep working.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Anonymous static QR files never depend on your account. If you use
            dynamic campaign redirects and cancel later, existing redirects stay
            active so printed materials do not go dark.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
