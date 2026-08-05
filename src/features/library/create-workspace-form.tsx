"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/slug";

const schema = z.object({
  agencyName: z.string().min(2, "Enter a workspace name"),
});

type FormValues = z.infer<typeof schema>;

export function CreateWorkspaceForm({ fullName }: { fullName?: string | null }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { agencyName: "" },
  });

  return (
    <form
      className="max-w-md space-y-4 rounded-xl border border-border bg-card p-5"
      onSubmit={handleSubmit((values) => {
        setFormError(null);
        startTransition(async () => {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) {
            setFormError("Sign in required.");
            return;
          }
          const name = values.agencyName.trim();
          const slug = `${slugify(name) || "agency"}-${user.id.slice(0, 6)}`;
          const { data: agency, error: agencyError } = await supabase
            .from("agencies")
            .insert({ name, slug })
            .select("id")
            .single();
          if (agencyError || !agency) {
            setFormError(agencyError?.message ?? "Could not create workspace.");
            return;
          }
          const { error: memberError } = await supabase
            .from("agency_members")
            .insert({
              agency_id: agency.id,
              user_id: user.id,
              role: "admin",
              display_name: fullName ?? user.email?.split("@")[0] ?? "Admin",
            });
          if (memberError) {
            setFormError(memberError.message);
            return;
          }
          toast.success("Workspace created");
          router.refresh();
        });
      })}
    >
      <div className="space-y-2">
        <Label htmlFor="agencyName">Workspace name</Label>
        <Input id="agencyName" {...register("agencyName")} />
        {errors.agencyName ? (
          <p className="text-xs text-destructive">{errors.agencyName.message}</p>
        ) : null}
      </div>
      {formError ? (
        <p className="text-sm text-destructive">{formError}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create workspace"}
      </Button>
    </form>
  );
}
