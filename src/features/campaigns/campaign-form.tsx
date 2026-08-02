"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createCampaignAction,
  updateCampaignAction,
} from "@/features/campaigns/actions";
import type { Campaign, Client } from "@/types";

const schema = z
  .object({
    clientId: z.string().min(1, "Select a client"),
    name: z.string().min(2, "Name must be at least 2 characters"),
    type: z.enum(["dynamic", "static"]),
    destinationUrl: z.string().optional(),
    staticContent: z.string().optional(),
    status: z.enum(["draft", "live", "paused", "expired"]),
    utm_source: z.string().optional(),
    utm_medium: z.string().optional(),
    utm_campaign: z.string().optional(),
    utm_term: z.string().optional(),
    utm_content: z.string().optional(),
    fg_color: z.string().optional(),
    bg_color: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.type === "dynamic" && !values.destinationUrl?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Destination URL is required",
        path: ["destinationUrl"],
      });
    }
    if (values.type === "static" && !values.staticContent?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Static content is required",
        path: ["staticContent"],
      });
    }
  });

type FormValues = z.infer<typeof schema>;

interface CampaignFormProps {
  clients: Client[];
  campaign?: Campaign;
  defaultClientId?: string;
}

export function CampaignForm({
  clients,
  campaign,
  defaultClientId,
}: CampaignFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      clientId: campaign?.client_id ?? defaultClientId ?? clients[0]?.id ?? "",
      name: campaign?.name ?? "",
      type: campaign?.type ?? "dynamic",
      destinationUrl: campaign?.destination_url ?? "",
      staticContent: campaign?.static_content ?? "",
      status: campaign?.status ?? "draft",
      utm_source: campaign?.utm_source ?? "",
      utm_medium: campaign?.utm_medium ?? "qr",
      utm_campaign: campaign?.utm_campaign ?? "",
      utm_term: campaign?.utm_term ?? "",
      utm_content: campaign?.utm_content ?? "",
      fg_color: campaign?.fg_color ?? "#000000",
      bg_color: campaign?.bg_color ?? "#FFFFFF",
    },
  });

  const type = watch("type");

  async function onSubmit(values: FormValues) {
    setError(null);

    if (campaign) {
      const result = await updateCampaignAction(campaign.id, {
        name: values.name,
        destinationUrl: values.destinationUrl,
        staticContent: values.staticContent,
        status: values.status,
        utm_source: values.utm_source,
        utm_medium: values.utm_medium,
        utm_campaign: values.utm_campaign,
        utm_term: values.utm_term,
        utm_content: values.utm_content,
        fg_color: values.fg_color,
        bg_color: values.bg_color,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Campaign updated");
      router.push(`/campaigns/${result.data.id}`);
      router.refresh();
      return;
    }

    const result = await createCampaignAction({
      clientId: values.clientId,
      name: values.name,
      type: values.type,
      destinationUrl: values.destinationUrl,
      staticContent: values.staticContent,
      status: values.status,
      utm_source: values.utm_source,
      utm_medium: values.utm_medium,
      utm_campaign: values.utm_campaign,
      utm_term: values.utm_term,
      utm_content: values.utm_content,
      fg_color: values.fg_color,
      bg_color: values.bg_color,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    toast.success("Campaign created");
    router.push(`/campaigns/${result.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-2xl space-y-5">
      {!campaign ? (
        <div className="space-y-2">
          <Label>Client</Label>
          <Controller
            control={control}
            name="clientId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.clientId ? (
            <p className="text-xs text-destructive">{errors.clientId.message}</p>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="name">Campaign name</Label>
        <Input id="name" placeholder="Spring window poster" {...register("name")} />
        {errors.name ? (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        ) : null}
      </div>

      {!campaign ? (
        <div className="space-y-2">
          <Label>Type</Label>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dynamic">Dynamic (editable redirect)</SelectItem>
                  <SelectItem value="static">Static (no tracking)</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      ) : null}

      {type === "dynamic" ? (
        <div className="space-y-2">
          <Label htmlFor="destinationUrl">Destination URL</Label>
          <Input
            id="destinationUrl"
            placeholder="https://client.com/promo"
            {...register("destinationUrl")}
          />
          {errors.destinationUrl ? (
            <p className="text-xs text-destructive">{errors.destinationUrl.message}</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="staticContent">Static content</Label>
          <Textarea
            id="staticContent"
            rows={3}
            placeholder="URL, text, or other payload encoded in the QR"
            {...register("staticContent")}
          />
          {errors.staticContent ? (
            <p className="text-xs text-destructive">{errors.staticContent.message}</p>
          ) : null}
        </div>
      )}

      <div className="space-y-2">
        <Label>Status</Label>
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="live">Live</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {type === "dynamic" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="utm_source">utm_source</Label>
            <Input id="utm_source" {...register("utm_source")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="utm_medium">utm_medium</Label>
            <Input id="utm_medium" {...register("utm_medium")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="utm_campaign">utm_campaign</Label>
            <Input id="utm_campaign" {...register("utm_campaign")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="utm_content">utm_content</Label>
            <Input id="utm_content" {...register("utm_content")} />
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fg_color">QR foreground</Label>
          <Input id="fg_color" type="color" {...register("fg_color")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bg_color">QR background</Label>
          <Input id="bg_color" type="color" {...register("bg_color")} />
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting || clients.length === 0}>
          {isSubmitting ? "Saving…" : campaign ? "Save changes" : "Create campaign"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            router.push(campaign ? `/campaigns/${campaign.id}` : "/campaigns")
          }
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
