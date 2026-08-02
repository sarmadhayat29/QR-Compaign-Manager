"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClientAction, updateClientAction } from "@/features/clients/actions";
import type { Client } from "@/types";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  website: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface ClientFormProps {
  client?: Client;
}

export function ClientForm({ client }: ClientFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: client?.name ?? "",
      website: client?.website ?? "",
      notes: client?.notes ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    const result = client
      ? await updateClientAction(client.id, values)
      : await createClientAction(values);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    toast.success(client ? "Client updated" : "Client created");
    router.push(`/clients/${result.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Client name</Label>
        <Input id="name" placeholder="Acme Coffee" {...register("name")} />
        {errors.name ? (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="website">Website (optional)</Label>
        <Input
          id="website"
          placeholder="https://example.com"
          {...register("website")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" rows={4} {...register("notes")} />
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : client ? "Save changes" : "Create client"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(client ? `/clients/${client.id}` : "/clients")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
