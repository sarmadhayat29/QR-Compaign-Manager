import { PageHeader } from "@/components/shared/page-header";
import { ClientForm } from "@/features/clients/client-form";

export default function NewClientPage() {
  return (
    <div>
      <PageHeader
        title="Add client"
        description="Create a client workspace to group campaigns and reports."
      />
      <ClientForm />
    </div>
  );
}
