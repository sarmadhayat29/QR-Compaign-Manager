"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createReportAction } from "@/features/reports/actions";
import type { Client } from "@/types";

interface CreateReportFormProps {
  clients: Client[];
  usageLabel: string;
}

export function CreateReportForm({ clients, usageLabel }: CreateReportFormProps) {
  const router = useRouter();
  const [clientId, setClientId] = useState<string>("all");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await createReportAction({
      clientId: clientId === "all" ? null : clientId,
      title: title.trim() || undefined,
    });

    setLoading(false);

    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success("Report generated");
    router.push(`/reports/${result.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-lg space-y-4">
      <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
        {usageLabel}
      </p>

      <div className="space-y-2">
        <Label>Scope</Label>
        <Select value={clientId} onValueChange={(v) => setClientId(v ?? "all")}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All clients" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients (agency-wide)</SelectItem>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Title (optional)</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Weekly campaign report"
        />
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? "Generating…" : "Generate report"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/reports")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
