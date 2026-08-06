import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Agency, AgencyMember, MemberRole } from "@/types";

export interface WorkspaceContext {
  userId: string;
  email: string | null;
  agency: Agency;
  membership: AgencyMember;
}

export async function requireWorkspace(): Promise<WorkspaceContext> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: membership, error } = await supabase
    .from("agency_members")
    .select("*, agencies(*)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (error || !membership) {
    throw new Error("No agency workspace found. Complete signup or accept an invite.");
  }

  const agencyRaw = membership.agencies as Agency | Agency[] | null;
  const agency = Array.isArray(agencyRaw) ? agencyRaw[0] : agencyRaw;

  if (!agency) {
    throw new Error("Agency not found.");
  }

  const member: AgencyMember = {
    id: membership.id,
    agency_id: membership.agency_id,
    user_id: membership.user_id,
    role: membership.role,
    display_name: membership.display_name,
    created_at: membership.created_at,
  };

  return {
    userId: user.id,
    email: user.email ?? null,
    agency: agency as Agency,
    membership: member,
  };
}

export function canManageClients(role: MemberRole): boolean {
  return role === "admin" || role === "account_manager";
}

export function canManageCampaigns(role: MemberRole): boolean {
  return role === "admin" || role === "account_manager" || role === "designer";
}

export function canDeleteCampaigns(role: MemberRole): boolean {
  return role === "admin" || role === "account_manager";
}

export function canManageTeam(role: MemberRole): boolean {
  return role === "admin";
}
