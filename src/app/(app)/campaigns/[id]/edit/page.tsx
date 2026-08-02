import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { CampaignForm } from "@/features/campaigns/campaign-form";
import { getCampaign } from "@/features/campaigns/actions";
import { listClients } from "@/features/clients/actions";

export default async function EditCampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [campaignResult, clientsResult] = await Promise.all([
    getCampaign(id),
    listClients(),
  ]);

  if (!campaignResult.ok) notFound();
  const clients = clientsResult.ok ? clientsResult.data : [];

  return (
    <div>
      <PageHeader
        title="Edit campaign"
        description="Update destination, status, UTMs, and QR colors without changing the printed code."
      />
      <CampaignForm clients={clients} campaign={campaignResult.data} />
    </div>
  );
}
