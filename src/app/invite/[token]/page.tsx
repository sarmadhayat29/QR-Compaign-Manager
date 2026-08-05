import Link from "next/link";
import { QrCode } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { InviteAcceptClient } from "@/features/team/invite-accept-client";
import { APP_NAME } from "@/lib/constants";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let agencyName: string | undefined;
  let email: string | undefined;
  let role: string | undefined;
  let error: string | undefined;
  let isAuthenticated = false;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);

      const { data, error: rpcError } = await supabase.rpc("get_invite_by_token", {
        invite_token: token,
      });

      if (rpcError) {
        error = rpcError.message;
      } else {
        const invite = Array.isArray(data) ? data[0] : data;
        if (!invite) {
          error = "Invite not found.";
        } else if (invite.status !== "pending") {
          error = "This invite is no longer valid.";
        } else {
          agencyName = invite.agency_name;
          email = invite.email;
          role = invite.role;
        }
      }
    } catch (e) {
      error = e instanceof Error ? e.message : "Failed to load invite";
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-12">
      <Link
        href="/"
        className="flex items-center gap-2 font-heading text-sm font-semibold"
      >
        <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
          <QrCode className="size-4" aria-hidden />
        </span>
        {APP_NAME}
      </Link>
      <InviteAcceptClient
        token={token}
        agencyName={agencyName}
        email={email}
        role={role}
        error={error}
        isAuthenticated={isAuthenticated}
      />
    </div>
  );
}
