import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLAN_LIMITS } from "@/lib/constants";

export default function SettingsPage() {
  const free = PLAN_LIMITS.free;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Workspace preferences, plan limits, and team access."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Current plan</CardTitle>
            <CardDescription>Free starter — upgrade when you grow.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>Client workspaces: {free.clients}</p>
            <p>Active campaigns: {free.campaigns}</p>
            <p>Team members: {free.members}</p>
            <p>Rule-based summaries / month: {free.aiSummariesPerMonth}</p>
            <p>Analytics history: {free.analyticsRetentionDays} days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Trust policy</CardTitle>
            <CardDescription>Printed codes keep working.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            If you cancel or downgrade, existing QR redirects remain active.
            Editing, advanced analytics, and insight generation pause — your
            clients’ printed materials do not go dark.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
