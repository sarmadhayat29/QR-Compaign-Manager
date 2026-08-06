"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { acceptInviteAction } from "@/features/team/actions";
import { isSupabaseConfigured } from "@/lib/env";

interface InviteAcceptClientProps {
  token: string;
  agencyName?: string;
  email?: string;
  role?: string;
  error?: string;
  isAuthenticated: boolean;
}

export function InviteAcceptClient({
  token,
  agencyName,
  email,
  role,
  error,
  isAuthenticated,
}: InviteAcceptClientProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(error ?? null);

  async function onAccept() {
    setPending(true);
    setFormError(null);
    const result = await acceptInviteAction(token);
    setPending(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  if (!isSupabaseConfigured()) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>Invite unavailable</CardTitle>
          <CardDescription>Configure Supabase to accept invites.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>Join {agencyName ?? "agency"}</CardTitle>
        <CardDescription>
          {email ? `Invited as ${role ?? "member"} · ${email}` : "Agency invite"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {formError ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        ) : null}

        {isAuthenticated ? (
          <Button className="w-full" onClick={onAccept} disabled={pending}>
            {pending ? "Joining…" : "Accept invite"}
          </Button>
        ) : (
          <div className="flex flex-col gap-2">
            <Button
              nativeButton={false}
              render={
                <Link
                  href={`/signup?invite=${token}${email ? `&email=${encodeURIComponent(email)}` : ""}`}
                />
              }
            >
              Create account & join
            </Button>
            <Button
              variant="outline"
              nativeButton={false} render={<Link href={`/login?next=/invite/${token}`} />}
            >
              Sign in to accept
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
