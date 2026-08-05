"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { slugify } from "@/lib/slug";
import { acceptInviteAction } from "@/features/team/actions";

const schema = z.object({
  fullName: z.string().min(2, "Enter your name"),
  agencyName: z.string().optional(),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type FormValues = z.infer<typeof schema>;

export function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const inviteEmail = searchParams.get("email") ?? "";
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      agencyName: "",
      email: inviteEmail,
      password: "",
    },
  });

  async function onSubmit(values: FormValues) {
    setFormError(null);

    if (!isSupabaseConfigured()) {
      setFormError(
        "Supabase is not configured. Add your free project keys to .env.local.",
      );
      return;
    }

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          full_name: values.fullName,
          agency_name: values.agencyName?.trim() || null,
        },
      },
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    if (!data.user) {
      setFormError("Check your email to confirm your account, then sign in.");
      return;
    }

    if (!data.session) {
      setFormError(
        "Account created. Confirm your email (or disable email confirmations in Supabase Auth settings for local dev), then sign in.",
      );
      return;
    }

    // Best-effort profile upsert (trigger also creates one)
    await supabase.from("profiles").upsert({
      user_id: data.user.id,
      display_name: values.fullName,
      email: values.email,
      updated_at: new Date().toISOString(),
    });

    if (inviteToken) {
      const result = await acceptInviteAction(inviteToken);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
      return;
    }

    const agencyName = values.agencyName?.trim();
    if (!agencyName || agencyName.length < 2) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    const baseSlug = slugify(agencyName) || "agency";
    const slug = `${baseSlug}-${data.user.id.slice(0, 6)}`;

    const { data: agency, error: agencyError } = await supabase
      .from("agencies")
      .insert({ name: agencyName, slug })
      .select("id")
      .single();

    if (agencyError || !agency) {
      setFormError(
        agencyError?.message ??
          "Account created. Agency workspace setup failed — you can retry from Settings.",
      );
      router.push("/dashboard");
      router.refresh();
      return;
    }

    const { error: memberError } = await supabase.from("agency_members").insert({
      agency_id: agency.id,
      user_id: data.user.id,
      role: "admin",
      display_name: values.fullName,
    });

    if (memberError) {
      setFormError(memberError.message);
      return;
    }

    router.push("/onboarding");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {inviteToken ? (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          You’re joining an agency via invite. Create your account with the invited email.
        </p>
      ) : (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          Create a free account to save QR codes. The public generator still
          works without signing in.
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="fullName">Your name</Label>
        <Input id="fullName" autoComplete="name" {...register("fullName")} />
        {errors.fullName ? (
          <p className="text-xs text-destructive">{errors.fullName.message}</p>
        ) : null}
      </div>

      {!inviteToken ? (
        <div className="space-y-2">
          <Label htmlFor="agencyName">
            Agency name{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="agencyName"
            placeholder="Leave blank for a personal library"
            {...register("agencyName")}
          />
          <p className="text-xs text-muted-foreground">
            Only needed for Campaign Manager (clients, dynamic QR, reports).
          </p>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register("email")}
        />
        {errors.email ? (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
        {errors.password ? (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        ) : null}
      </div>

      {formError ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting
          ? "Creating account…"
          : inviteToken
            ? "Join agency"
            : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={
            inviteToken
              ? `/login?next=${encodeURIComponent(`/invite/${inviteToken}`)}`
              : "/login"
          }
          className="font-medium text-foreground hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
