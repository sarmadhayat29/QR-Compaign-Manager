import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { CampaignForm } from "@/features/campaigns/campaign-form";
import { listClients } from "@/features/clients/actions";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader title="New campaign" description="Configure Supabase to continue." />
        <EmptyState title="Not configured" description="Add keys to .env.local." />
      </div>
    );
  }

  const { client: defaultClientId } = await searchParams;
  const clientsResult = await listClients();
  const clients = clientsResult.ok ? clientsResult.data : [];

  return (
    <div>
      <PageHeader
        title="New campaign"
        description="Create a dynamic QR campaign with editable destination and UTM passthrough."
      />

      {clients.length === 0 ? (
        <EmptyState
          title="Add a client first"
          description="Campaigns belong to a client workspace."
          action={
            <Button nativeButton={false} render={<Link href="/clients/new" />}>Add client</Button>
          }
        />
      ) : (
        <CampaignForm clients={clients} defaultClientId={defaultClientId} />
      )}
    </div>
  );
}
