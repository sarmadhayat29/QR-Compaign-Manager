"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertWithinLimit } from "@/lib/plans";
import { slugify } from "@/lib/slug";
import {
  canManageClients,
  requireWorkspace,
} from "@/lib/workspace";
import type { Client } from "@/types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function listClients(): Promise<ActionResult<Client[]>> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("agency_id", agency.id)
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as Client[] };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load clients" };
  }
}

export async function getClient(id: string): Promise<ActionResult<Client>> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("id", id)
      .eq("agency_id", agency.id)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Client not found" };
    return { ok: true, data: data as Client };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to load client" };
  }
}

export async function createClientAction(input: {
  name: string;
  website?: string;
  notes?: string;
}): Promise<ActionResult<Client>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageClients(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to manage clients." };
    }

    const name = input.name.trim();
    if (name.length < 2) {
      return { ok: false, error: "Client name must be at least 2 characters." };
    }

    const supabase = await createClient();
    const { count } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("agency_id", ctx.agency.id);

    assertWithinLimit(ctx.agency.plan, "clients", count ?? 0);

    let slug = slugify(name) || "client";
    const { count: slugCount } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("agency_id", ctx.agency.id)
      .eq("slug", slug);

    if ((slugCount ?? 0) > 0) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const { data, error } = await supabase
      .from("clients")
      .insert({
        agency_id: ctx.agency.id,
        name,
        slug,
        website: input.website?.trim() || null,
        notes: input.notes?.trim() || null,
        created_by: ctx.userId,
      })
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath("/clients");
    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
    return { ok: true, data: data as Client };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create client" };
  }
}

export async function updateClientAction(
  id: string,
  input: { name: string; website?: string; notes?: string },
): Promise<ActionResult<Client>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageClients(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to manage clients." };
    }

    const name = input.name.trim();
    if (name.length < 2) {
      return { ok: false, error: "Client name must be at least 2 characters." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("clients")
      .update({
        name,
        website: input.website?.trim() || null,
        notes: input.notes?.trim() || null,
      })
      .eq("id", id)
      .eq("agency_id", ctx.agency.id)
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath("/clients");
    revalidatePath(`/clients/${id}`);
    return { ok: true, data: data as Client };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update client" };
  }
}

export async function deleteClientAction(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageClients(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to delete clients." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("clients")
      .delete()
      .eq("id", id)
      .eq("agency_id", ctx.agency.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/clients");
    revalidatePath("/campaigns");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete client" };
  }
}
