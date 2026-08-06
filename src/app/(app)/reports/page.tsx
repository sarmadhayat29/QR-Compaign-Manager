import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listReports, getReportUsage } from "@/features/reports/actions";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader
          title="Reports"
          description="Generate client-ready summaries with rule-based insights."
        />
        <EmptyState
          title="Configure Supabase"
          description="Add free-tier keys to .env.local to generate reports."
        />
      </div>
    );
  }

  const [reportsResult, usageResult] = await Promise.all([
    listReports(),
    getReportUsage(),
  ]);
  const reports = reportsResult.ok ? reportsResult.data : [];
  const usage = usageResult.ok ? usageResult.data : null;

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Client-ready executive summaries, health alerts, and next actions — without spreadsheet scrambling."
        actions={
          <Button nativeButton={false} render={<Link href="/reports/new" />}>New report</Button>
        }
      />

      {usage ? (
        <p className="mb-4 text-sm text-muted-foreground">
          Insight summaries this month:{" "}
          <span className="font-medium text-foreground">
            {usage.used}
            {usage.limit < 0 ? " (unlimited)" : ` / ${usage.limit}`}
          </span>
        </p>
      ) : null}

      {!reportsResult.ok ? (
        <p className="mb-4 text-sm text-destructive">{reportsResult.error}</p>
      ) : null}

      {reports.length === 0 ? (
        <EmptyState
          title="No reports yet"
          description="Generate a weekly report for a client or the whole agency in under a minute."
          action={
            <Button nativeButton={false} render={<Link href="/reports/new" />}>Generate first report</Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => {
                const clientName =
                  report.clients && !Array.isArray(report.clients)
                    ? report.clients.name
                    : "All clients";
                return (
                  <TableRow key={report.id}>
                    <TableCell>
                      <Link
                        href={`/reports/${report.id}`}
                        className="font-medium hover:underline"
                      >
                        {report.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{clientName}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {report.period_start} → {report.period_end}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDistanceToNow(new Date(report.created_at), {
                        addSuffix: true,
                      })}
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
