"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertWithinLimit } from "@/lib/plans";
import { randomShortCode } from "@/lib/slug";
import { validateDestinationUrl } from "@/lib/url";
import {
  canDeleteCampaigns,
  canManageCampaigns,
  requireWorkspace,
} from "@/lib/workspace";
import type { Campaign, CampaignStatus, CampaignType } from "@/types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function uniqueShortCode(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<string> {
  for (let i = 0; i < 8; i += 1) {
    const code = randomShortCode(8);
    const { data } = await supabase
      .from("campaigns")
      .select("id")
      .eq("short_code", code)
      .maybeSingle();
    if (!data) return code;
  }
  return randomShortCode(12);
}

export async function listCampaigns(filters?: {
  clientId?: string;
  status?: CampaignStatus;
}): Promise<ActionResult<(Campaign & { clients?: { name: string } | null })[]>> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    let query = supabase
      .from("campaigns")
      .select("*, clients(name)")
      .eq("agency_id", agency.id)
      .order("updated_at", { ascending: false });

    if (filters?.clientId) query = query.eq("client_id", filters.clientId);
    if (filters?.status) query = query.eq("status", filters.status);

    const { data, error } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as (Campaign & { clients?: { name: string } | null })[] };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to load campaigns",
    };
  }
}

export async function getCampaign(id: string): Promise<
  ActionResult<Campaign & { clients?: { name: string } | null }>
> {
  try {
    const { agency } = await requireWorkspace();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("campaigns")
      .select("*, clients(name)")
      .eq("id", id)
      .eq("agency_id", agency.id)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Campaign not found" };
    return {
      ok: true,
      data: data as Campaign & { clients?: { name: string } | null },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to load campaign",
    };
  }
}

export async function createCampaignAction(input: {
  clientId: string;
  name: string;
  type: CampaignType;
  destinationUrl?: string;
  staticContent?: string;
  status?: CampaignStatus;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  fg_color?: string;
  bg_color?: string;
}): Promise<ActionResult<Campaign>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to manage campaigns." };
    }

    const name = input.name.trim();
    if (name.length < 2) {
      return { ok: false, error: "Campaign name must be at least 2 characters." };
    }

    let destinationUrl: string | null = null;
    let staticContent: string | null = null;

    if (input.type === "dynamic") {
      if (!input.destinationUrl) {
        return { ok: false, error: "Destination URL is required for dynamic campaigns." };
      }
      destinationUrl = validateDestinationUrl(input.destinationUrl);
    } else {
      const content = input.staticContent?.trim();
      if (!content) {
        return { ok: false, error: "Static content is required." };
      }
      staticContent = content;
    }

    const supabase = await createClient();

    const { data: client } = await supabase
      .from("clients")
      .select("id")
      .eq("id", input.clientId)
      .eq("agency_id", ctx.agency.id)
      .maybeSingle();

    if (!client) {
      return { ok: false, error: "Client not found in your agency." };
    }

    const { count } = await supabase
      .from("campaigns")
      .select("*", { count: "exact", head: true })
      .eq("agency_id", ctx.agency.id);

    assertWithinLimit(ctx.agency.plan, "campaigns", count ?? 0);

    const status = input.status ?? "draft";
    const shortCode = await uniqueShortCode(supabase);

    const { data, error } = await supabase
      .from("campaigns")
      .insert({
        agency_id: ctx.agency.id,
        client_id: input.clientId,
        name,
        short_code: shortCode,
        type: input.type,
        status,
        destination_url: destinationUrl,
        static_content: staticContent,
        utm_source: input.utm_source?.trim() || null,
        utm_medium: input.utm_medium?.trim() || "qr",
        utm_campaign: input.utm_campaign?.trim() || slugFromName(name),
        utm_term: input.utm_term?.trim() || null,
        utm_content: input.utm_content?.trim() || null,
        fg_color: input.fg_color || "#000000",
        bg_color: input.bg_color || "#FFFFFF",
        launched_at: status === "live" ? new Date().toISOString() : null,
        created_by: ctx.userId,
      })
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath("/campaigns");
    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
    revalidatePath(`/clients/${input.clientId}`);
    return { ok: true, data: data as Campaign };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to create campaign",
    };
  }
}

function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export async function updateCampaignAction(
  id: string,
  input: {
    name?: string;
    destinationUrl?: string;
    staticContent?: string;
    status?: CampaignStatus;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_term?: string;
    utm_content?: string;
    fg_color?: string;
    bg_color?: string;
  },
): Promise<ActionResult<Campaign>> {
  try {
    const ctx = await requireWorkspace();
    if (!canManageCampaigns(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to manage campaigns." };
    }

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .eq("agency_id", ctx.agency.id)
      .maybeSingle();

    if (!existing) return { ok: false, error: "Campaign not found" };

    const updates: Record<string, unknown> = {};

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (name.length < 2) {
        return { ok: false, error: "Campaign name must be at least 2 characters." };
      }
      updates.name = name;
    }

    if (existing.type === "dynamic" && input.destinationUrl !== undefined) {
      updates.destination_url = validateDestinationUrl(input.destinationUrl);
    }

    if (existing.type === "static" && input.staticContent !== undefined) {
      const content = input.staticContent.trim();
      if (!content) return { ok: false, error: "Static content is required." };
      updates.static_content = content;
    }

    if (input.status !== undefined) {
      updates.status = input.status;
      if (input.status === "live" && !existing.launched_at) {
        updates.launched_at = new Date().toISOString();
      }
    }

    if (input.utm_source !== undefined) updates.utm_source = input.utm_source.trim() || null;
    if (input.utm_medium !== undefined) updates.utm_medium = input.utm_medium.trim() || null;
    if (input.utm_campaign !== undefined) {
      updates.utm_campaign = input.utm_campaign.trim() || null;
    }
    if (input.utm_term !== undefined) updates.utm_term = input.utm_term.trim() || null;
    if (input.utm_content !== undefined) updates.utm_content = input.utm_content.trim() || null;
    if (input.fg_color !== undefined) updates.fg_color = input.fg_color;
    if (input.bg_color !== undefined) updates.bg_color = input.bg_color;

    const { data, error } = await supabase
      .from("campaigns")
      .update(updates)
      .eq("id", id)
      .eq("agency_id", ctx.agency.id)
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    revalidatePath("/dashboard");
    return { ok: true, data: data as Campaign };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to update campaign",
    };
  }
}

export async function deleteCampaignAction(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireWorkspace();
    if (!canDeleteCampaigns(ctx.membership.role)) {
      return { ok: false, error: "You do not have permission to delete campaigns." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("campaigns")
      .delete()
      .eq("id", id)
      .eq("agency_id", ctx.agency.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/campaigns");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to delete campaign",
    };
  }
}
