import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getClient } from "@/features/clients/actions";
import { listCampaigns } from "@/features/campaigns/actions";
import { DeleteClientButton } from "@/features/clients/delete-client-button";
import { CAMPAIGN_STATUS_LABELS } from "@/lib/constants";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getClient(id);
  if (!result.ok) notFound();

  const client = result.data;
  const campaignsResult = await listCampaigns({ clientId: id });
  const campaigns = campaignsResult.ok ? campaignsResult.data : [];

  return (
    <div>
      <PageHeader
        title={client.name}
        description={client.website ?? "Client workspace"}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href={`/clients/${id}/edit`} />}>
              Edit
            </Button>
            <Button nativeButton={false} render={<Link href={`/campaigns/new?client=${id}`} />}>
              New campaign
            </Button>
            <DeleteClientButton clientId={id} />
          </div>
        }
      />

      {client.notes ? (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground whitespace-pre-wrap">
            {client.notes}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Campaigns</CardTitle>
          <CardDescription>
            {campaigns.length} campaign{campaigns.length === 1 ? "" : "s"} for this client
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {campaigns.length === 0 ? (
            <p className="text-sm text-muted-foreground">No campaigns yet.</p>
          ) : (
            campaigns.map((c) => (
              <Link
                key={c.id}
                href={`/campaigns/${c.id}`}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/40"
              >
                <span className="font-medium">{c.name}</span>
                <Badge variant="secondary">
                  {CAMPAIGN_STATUS_LABELS[c.status] ?? c.status}
                </Badge>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
