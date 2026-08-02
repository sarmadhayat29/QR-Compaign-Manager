"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertWithinLimit } from "@/lib/plans";
import { canManageTeam, requireWorkspace } from "@/lib/workspace";
import type { AgencyMember, MemberRole } from "@/types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface InviteRow {
  id: string;
  agency_id: string;
  email: string;
  role: MemberRole;
  token: string;
  status: "pending" | "accepted" | "revoked";
  created_at: string;
}

export async function listMembers(): Promise<ActionResult<AgencyMember[]>> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("agency_members")
      .select("*")
      .eq("agency_id", agency.id)
      .order("created_at", { ascending: true });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AgencyMember[] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load team" };
  }
}

export async function listInvites(): Promise<ActionResult<InviteRow[]>> {
  try {
    const { agency, membership } = await requireWorkspace();
    if (!canManageTeam(membership.role)) {
      return { ok: false, error: "Only admins can manage invites." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("agency_invites")
      .select("*")
      .eq("agency_id", agency.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as InviteRow[] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load invites" };
  }
}

export async function createInviteAction(input: {
  email: string;
  role: MemberRole;
}): Promise<ActionResult<InviteRow>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageTeam(ctx.membership.role)) {
      return { ok: false, error: "Only admins can invite teammates." };
    }

    const email = input.email.trim().toLowerCase();
    if (!email.includes("@")) {
      return { ok: false, error: "Enter a valid email." };
    }

    if (input.role === "admin") {
      // Allow admin invites
    }

    const supabase = await createClient();
    const { count } = await supabase
      .from("agency_members")
      .select("*", { count: "exact", head: true })
      .eq("agency_id", ctx.agency.id);

    const { count: pendingCount } = await supabase
      .from("agency_invites")
      .select("*", { count: "exact", head: true })
      .eq("agency_id", ctx.agency.id)
      .eq("status", "pending");

    assertWithinLimit(
      ctx.agency.plan,
      "members",
      (count ?? 0) + (pendingCount ?? 0),
    );

    const { data, error } = await supabase
      .from("agency_invites")
      .insert({
        agency_id: ctx.agency.id,
        email,
        role: input.role,
        invited_by: ctx.userId,
      })
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath("/settings/team");
    return { ok: true, data: data as InviteRow };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create invite" };
  }
}

export async function revokeInviteAction(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageTeam(ctx.membership.role)) {
      return { ok: false, error: "Only admins can revoke invites." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("agency_invites")
      .update({ status: "revoked" })
      .eq("id", id)
      .eq("agency_id", ctx.agency.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/settings/team");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to revoke invite" };
  }
}

export async function acceptInviteAction(token: string): Promise<ActionResult> {
  try {
    const { requireUser } = await import("@/lib/auth");
    await requireUser();
    const supabase = await createClient();

    const { error } = await supabase.rpc("accept_agency_invite", {
      invite_token: token,
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath("/dashboard");
    revalidatePath("/settings/team");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to accept invite" };
  }
}
