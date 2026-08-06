import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listCampaigns } from "@/features/campaigns/actions";
import { CAMPAIGN_STATUS_LABELS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader
          title="Campaigns"
          description="Create, organize, and monitor dynamic QR campaigns across clients."
        />
        <EmptyState
          title="Configure Supabase"
          description="Add free-tier keys to .env.local to manage campaigns."
        />
      </div>
    );
  }

  const result = await listCampaigns();
  const campaigns = result.ok ? result.data : [];
  const error = result.ok ? null : result.error;

  return (
    <div>
      <PageHeader
        title="Campaigns"
        description="Create, organize, and monitor dynamic QR campaigns across clients."
        actions={
          <Button nativeButton={false} render={<Link href="/campaigns/new" />}>New campaign</Button>
        }
      />

      {error ? (
        <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {campaigns.length === 0 ? (
        <EmptyState
          title="No campaigns yet"
          description="Dynamic QR campaigns let you edit destinations anytime and track performance after print."
          action={
            <Button nativeButton={false} render={<Link href="/campaigns/new" />}>
              Create first campaign
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Health</TableHead>
                <TableHead className="text-right">Scans</TableHead>
                <TableHead className="text-right">Uniques</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((c) => {
                const clientName =
                  c.clients && !Array.isArray(c.clients)
                    ? c.clients.name
                    : Array.isArray(c.clients)
                      ? c.clients[0]?.name
                      : "—";
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link
                        href={`/campaigns/${c.id}`}
                        className="font-medium hover:underline"
                      >
                        {c.name}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        /r/{c.short_code}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {clientName ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {CAMPAIGN_STATUS_LABELS[c.status] ?? c.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          c.health_status === "critical"
                            ? "destructive"
                            : "outline"
                        }
                      >
                        {c.health_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.total_scans}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.unique_scanners}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
