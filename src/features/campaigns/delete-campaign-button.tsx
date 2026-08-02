"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteCampaignAction } from "@/features/campaigns/actions";

export function DeleteCampaignButton({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this campaign? Printed codes will stop resolving.")) return;
    setLoading(true);
    const result = await deleteCampaignAction(campaignId);
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Campaign deleted");
    router.push("/campaigns");
    router.refresh();
  }

  return (
    <Button variant="destructive" onClick={onDelete} disabled={loading}>
      {loading ? "Deleting…" : "Delete"}
    </Button>
  );
}
