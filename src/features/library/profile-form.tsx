"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfileAction } from "@/features/library/actions";
import type { UserProfile } from "@/features/library/types";

export function ProfileForm({ profile }: { profile: UserProfile | null }) {
  const router = useRouter();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="max-w-md space-y-4 rounded-xl border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await updateProfileAction({ displayName: name });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Profile updated");
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="display-name">Display name</Label>
        <Input
          id="display-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
          minLength={2}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          value={profile?.email ?? ""}
          readOnly
          disabled
          className="opacity-80"
        />
        <p className="text-xs text-muted-foreground">
          Email is managed by your login provider.
        </p>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
