import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { TeamManager } from "@/features/team/team-manager";
import { listInvites, listMembers, type InviteRow } from "@/features/team/actions";
import type { AgencyMember } from "@/types";
import { requireWorkspace, canManageTeam } from "@/lib/workspace";
import { getPublicAppUrl, isSupabaseConfigured } from "@/lib/env";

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

  let members: AgencyMember[] = [];
  let invites: InviteRow[] = [];
  let canInvite = false;
  let appUrl = getPublicAppUrl();
  let membersError: string | null = null;
  let loadError: string | null = null;

  try {
    const ctx = await requireWorkspace();
    const membersResult = await listMembers();
    const invitesResult = canManageTeam(ctx.membership.role)
      ? await listInvites()
      : { ok: true as const, data: [] };

    members = membersResult.ok ? membersResult.data : [];
    invites = invitesResult.ok ? invitesResult.data : [];
    membersError = membersResult.ok ? null : membersResult.error;
    canInvite = canManageTeam(ctx.membership.role);
    appUrl = getPublicAppUrl();
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Unable to load team.";
  }

  if (loadError) {
    return (
      <div>
        <PageHeader
          title="Team"
          description="Invite Account Managers and Designers to your agency workspace."
        />
        <EmptyState title="Sign in required" description={loadError} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Team"
        description="Invite Account Managers and Designers to your agency workspace."
      />
      {membersError ? (
        <p className="mb-4 text-sm text-destructive">{membersError}</p>
      ) : null}
      <TeamManager
        members={members}
        invites={invites}
        canInvite={canInvite}
        appUrl={appUrl}
      />
    </div>
  );
}
