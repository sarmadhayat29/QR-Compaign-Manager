import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { TeamManager } from "@/features/team/team-manager";
import { listInvites, listMembers } from "@/features/team/actions";
import { requireWorkspace, canManageTeam } from "@/lib/workspace";
import { getEnv, isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function TeamSettingsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader
          title="Team"
          description="Invite Account Managers and Designers to your agency workspace."
        />
        <EmptyState
          title="Configure Supabase"
          description="Add your free-tier keys to .env.local to manage team members."
        />
      </div>
    );
  }

  try {
    const ctx = await requireWorkspace();
    const membersResult = await listMembers();
    const invitesResult = canManageTeam(ctx.membership.role)
      ? await listInvites()
      : { ok: true as const, data: [] };

    const members = membersResult.ok ? membersResult.data : [];
    const invites = invitesResult.ok ? invitesResult.data : [];
    const appUrl = getEnv().NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    return (
      <div>
        <PageHeader
          title="Team"
          description="Invite Account Managers and Designers to your agency workspace."
        />
        {!membersResult.ok ? (
          <p className="mb-4 text-sm text-destructive">{membersResult.error}</p>
        ) : null}
        <TeamManager
          members={members}
          invites={invites}
          canInvite={canManageTeam(ctx.membership.role)}
          appUrl={appUrl}
        />
      </div>
    );
  } catch (e) {
    return (
      <div>
        <PageHeader
          title="Team"
          description="Invite Account Managers and Designers to your agency workspace."
        />
        <EmptyState
          title="Sign in required"
          description={e instanceof Error ? e.message : "Unable to load team."}
        />
      </div>
    );
  }
}
