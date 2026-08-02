import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ClientForm } from "@/features/clients/client-form";
import { getClient } from "@/features/clients/actions";

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getClient(id);
  if (!result.ok) notFound();

  return (
    <div>
      <PageHeader
        title="Edit client"
        description="Update client details for your agency workspace."
      />
      <ClientForm client={result.data} />
    </div>
  );
}
