"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Check, Link2, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createShareLinkAction,
  revokeShareLinkAction,
} from "@/features/reports/actions";

interface ShareControlsProps {
  reportId: string;
  shares: Array<{
    id: string;
    token: string;
    expires_at: string | null;
    revoked_at: string | null;
    created_at: string;
  }>;
  appUrl: string;
}

export function ShareControls({ reportId, shares, appUrl }: ShareControlsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const active = shares.filter((s) => !s.revoked_at);

  async function createShare() {
    setLoading(true);
    const result = await createShareLinkAction(reportId, 30);
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    await navigator.clipboard.writeText(result.data.url);
    toast.success("Share link created and copied");
    router.refresh();
  }

  async function copy(token: string) {
    const url = `${appUrl.replace(/\/$/, "")}/share/${token}`;
    await navigator.clipboard.writeText(url);
    setCopied(token);
    toast.success("Copied");
    setTimeout(() => setCopied(null), 1500);
  }

  async function revoke(id: string) {
    const result = await revokeShareLinkAction(id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Link revoked");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <Button type="button" onClick={createShare} disabled={loading} size="sm">
        <Link2 className="size-4" />
        {loading ? "Creating…" : "Create client share link"}
      </Button>

      {active.length > 0 ? (
        <ul className="space-y-2">
          {active.map((share) => (
            <li
              key={share.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-xs">
                  /share/{share.token.slice(0, 10)}…
                </p>
                <p className="text-xs text-muted-foreground">
                  {share.expires_at
                    ? `Expires ${new Date(share.expires_at).toLocaleDateString()}`
                    : "No expiry"}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => copy(share.token)}
                >
                  {copied === share.token ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  Copy
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => revoke(share.id)}
                >
                  <Ban className="size-3.5" />
                  Revoke
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No active share links. Create one for a private client-facing page.
        </p>
      )}
    </div>
  );
}
