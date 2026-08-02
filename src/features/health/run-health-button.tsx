"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Activity, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  runAgencyHealthChecks,
  runCampaignHealthCheck,
} from "@/features/health/actions";

export function RunHealthCheckButton({
  campaignId,
  variant = "outline",
  size = "sm",
}: {
  campaignId?: string;
  variant?: "outline" | "default" | "secondary";
  size?: "sm" | "xs" | "default";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const result = campaignId
        ? await runCampaignHealthCheck(campaignId)
        : await runAgencyHealthChecks();

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      if (campaignId && "status" in result.data) {
        toast.success(`${result.data.status}: ${result.data.message}`);
      } else if (!campaignId && "checked" in result.data) {
        toast.success(
          `Checked ${result.data.checked} campaigns · ${result.data.issues} need attention`,
        );
      }
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={pending}
      onClick={onClick}
    >
      {campaignId ? (
        <ShieldCheck className="size-4" />
      ) : (
        <Activity className="size-4" />
      )}
      {pending ? "Checking…" : campaignId ? "Run health check" : "Check all campaigns"}
    </Button>
  );
}
