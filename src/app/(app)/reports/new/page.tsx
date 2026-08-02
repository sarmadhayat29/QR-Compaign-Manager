import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { CreateReportForm } from "@/features/reports/create-report-form";
import { listClients } from "@/features/clients/actions";
import { getReportUsage } from "@/features/reports/actions";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function NewReportPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader title="New report" description="Configure Supabase first." />
        <EmptyState title="Not configured" description="Add keys to .env.local." />
      </div>
    );
  }

  const [clientsResult, usageResult] = await Promise.all([
    listClients(),
    getReportUsage(),
  ]);
  const clients = clientsResult.ok ? clientsResult.data : [];
  const usage = usageResult.ok ? usageResult.data : null;

  const usageLabel = usage
    ? usage.limit < 0
      ? `Unlimited insight summaries on your plan. Used ${usage.used} this month.`
      : `Free-tier insight summaries: ${usage.used} / ${usage.limit} used this month.`
    : "Usage unavailable.";

  return (
    <div>
      <PageHeader
        title="New report"
        description="Builds a rule-based executive summary, recommendations, and metrics for the current week."
      />
      <CreateReportForm clients={clients} usageLabel={usageLabel} />
    </div>
  );
}
