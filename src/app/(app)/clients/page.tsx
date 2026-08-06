import Link from "next/link";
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
import { listClients } from "@/features/clients/actions";
import { formatDistanceToNow } from "date-fns";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div>
        <PageHeader title="Clients" description="Organize every client workspace your agency manages." />
        <EmptyState
          title="Configure Supabase"
          description="Add free-tier keys to .env.local to manage clients."
        />
      </div>
    );
  }

  const result = await listClients();
  const clients = result.ok ? result.data : [];
  const error = result.ok ? null : result.error;

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Organize every client workspace your agency manages."
        actions={
          <Button nativeButton={false} render={<Link href="/clients/new" />}>Add client</Button>
        }
      />

      {error ? (
        <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {clients.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Add your first client to start grouping campaigns, reports, and health alerts."
          action={
            <Button nativeButton={false} render={<Link href="/clients/new" />}>Add client</Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell>
                    <Link
                      href={`/clients/${client.id}`}
                      className="font-medium hover:underline"
                    >
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {client.website ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDistanceToNow(new Date(client.created_at), {
                      addSuffix: true,
                    })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
