import Link from "next/link";
import { PageHeader, StatCard, EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LibraryEmptyState } from "@/features/library/library-empty-state";
import {
  getLibraryOverviewAction,
  listActivityAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { getOptionalWorkspace } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { CAMPAIGN_MANAGER_ENABLED } from "@/lib/features";
import { qrDestinationLabel } from "@/features/library/qr-download";

export const dynamic = "force-dynamic";

function activityCopy(action: string, label: string | null) {
  const name = label ?? "a QR";
  switch (action) {
    case "created":
      return `Saved ${name}`;
    case "duplicated":
      return `Duplicated ${name}`;
    case "favorited":
      return `Favorited ${name}`;
    case "unfavorited":
      return `Removed favorite on ${name}`;
    case "archived":
      return `Archived ${name}`;
    case "restored":
      return `Restored ${name}`;
    case "deleted":
      return `Deleted ${name}`;
    case "downloaded":
      return `Downloaded ${name}`;
    case "moved":
      return `Moved ${name}`;
    case "tagged":
      return `Updated tags on ${name}`;
    case "updated":
      return `Updated ${name}`;
    case "destination_updated":
      return `Updated destination for ${name}`;
    case "activated":
      return `Activated ${name}`;
    case "deactivated":
      return `Paused ${name}`;
    default:
      return `${action} · ${name}`;
  }
}

export default async function DashboardOverviewPage() {
  const configured = isSupabaseConfigured();
  let stats = {
    total: 0,
    favorites: 0,
    downloads: 0,
    recentCount: 0,
    archived: 0,
  };
  let loadError: string | null = null;
  const workspace =
    CAMPAIGN_MANAGER_ENABLED && configured
      ? await getOptionalWorkspace()
      : null;

  const libraryResult = configured
    ? await listSavedQrCodesAction({ limit: 50, archived: "active" })
    : { ok: true as const, data: [] };
  const activityResult = configured
    ? await listActivityAction(12)
    : { ok: true as const, data: [] };

  const recentItems = libraryResult.ok ? libraryResult.data.slice(0, 6) : [];
  const dynamicItems = libraryResult.ok
    ? libraryResult.data.filter((item) => item.qr_kind === "dynamic").slice(0, 8)
    : [];

  if (configured) {
    const overview = await getLibraryOverviewAction();
    if (overview.ok) stats = overview.data;
    else loadError = overview.error;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="Library health, recent activity, and quick access to your QR codes."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/my-qr" />}
            >
              Open library
            </Button>
            <Button nativeButton={false} render={<Link href="/template/custom" />}>
              Create QR
            </Button>
          </div>
        }
      />

      {!configured ? (
        <EmptyState
          title="Auth not configured"
          description="Add Supabase keys to enable accounts, saving, and your dashboard library."
        />
      ) : null}

      {loadError ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {loadError}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="My QR codes" value={String(stats.total)} />
        <StatCard label="Favorites" value={String(stats.favorites)} />
        <StatCard label="Downloads" value={String(stats.downloads)} />
        <StatCard label="Updated this week" value={String(stats.recentCount)} />
        <StatCard label="Archived" value={String(stats.archived)} />
      </div>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight">
              Dynamic QR codes
            </h2>
            <p className="text-sm text-muted-foreground">
              Status, scans, and tracking for codes with a Vyru redirect link.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/template/custom" />}
          >
            Create QR
          </Button>
        </div>
        {dynamicItems.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No dynamic QR codes yet. Create a URL QR and choose Dynamic to
            track scans.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {dynamicItems.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 flex-wrap items-center gap-3 px-4 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {item.is_active ? "Active" : "Paused"} · {item.total_scans}{" "}
                    scan{item.total_scans === 1 ? "" : "s"} ·{" "}
                    {item.last_scanned_at
                      ? `Last ${new Date(item.last_scanned_at).toLocaleDateString()}`
                      : "No scans yet"}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                    {qrDestinationLabel(item)}
                  </span>
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/my-qr/${item.id}`} />}
                  >
                    Preview
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/my-qr/${item.id}#analytics`} />}
                  >
                    Track
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/my-qr/${item.id}#edit-destination`} />}
                  >
                    Edit
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold tracking-tight">
                Recent codes
              </h2>
              <p className="text-sm text-muted-foreground">
                Latest saves in your library.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/recent" />}
            >
              View all
            </Button>
          </div>
          {recentItems.length > 0 ? (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {recentItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/my-qr/${item.id}`}
                    className="flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white dark:bg-zinc-50">
                      {item.preview_data_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.preview_data_url}
                          alt={`QR preview for ${item.label}`}
                          className="size-full object-contain p-1"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.qr_kind === "dynamic" ? "Dynamic" : "Static"} ·{" "}
                        {item.content_type.toUpperCase()} ·{" "}
                        {new Date(item.updated_at).toLocaleDateString()}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <LibraryEmptyState
              title="No saved QR codes yet"
              description="Generate a code on the public page and tap Save to account."
            />
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight">
              Recent activity
            </h2>
            <p className="text-sm text-muted-foreground">
              Creates, favorites, downloads, archives, and more.
            </p>
          </div>
          {activityResult.ok && activityResult.data.length > 0 ? (
            <ol className="space-y-2 rounded-xl border border-border p-3">
              {activityResult.data.map((row) => (
                <li
                  key={row.id}
                  className="flex min-w-0 items-start justify-between gap-3 rounded-lg px-2 py-2 text-sm"
                >
                  <span className="min-w-0 text-pretty">
                    {activityCopy(row.action, row.label)}
                  </span>
                  <time className="shrink-0 text-[11px] text-muted-foreground whitespace-nowrap">
                    {new Date(row.created_at).toLocaleDateString()}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Activity will appear as you save and manage QR codes.
            </div>
          )}
        </section>
      </div>

      {CAMPAIGN_MANAGER_ENABLED && workspace ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Campaign Manager</CardTitle>
            <CardDescription>
              Workspace “{workspace.agency.name}” is connected for client
              campaigns and scan analytics.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/campaigns" />}
            >
              Campaigns
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/clients" />}
            >
              Clients
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/reports" />}
            >
              Reports
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
