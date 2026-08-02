"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateCampaignAction } from "@/features/campaigns/actions";
import type { Campaign, CampaignStatus } from "@/types";

export function CampaignStatusActions({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function setStatus(status: CampaignStatus) {
    startTransition(async () => {
      const result = await updateCampaignAction(campaign.id, { status });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Status set to ${status}`);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-1">
      {campaign.status !== "live" ? (
        <Button size="xs" disabled={pending} onClick={() => setStatus("live")}>
          Go live
        </Button>
      ) : null}
      {campaign.status === "live" ? (
        <Button
          size="xs"
          variant="outline"
          disabled={pending}
          onClick={() => setStatus("paused")}
        >
          Pause
        </Button>
      ) : null}
      {campaign.status === "paused" ? (
        <Button
          size="xs"
          variant="outline"
          disabled={pending}
          onClick={() => setStatus("live")}
        >
          Resume
        </Button>
      ) : null}
    </div>
  );
}
