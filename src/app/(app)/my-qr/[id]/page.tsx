import { notFound } from "next/navigation";
import {
  getQrScanStatsAction,
  getSavedQrAction,
  listFoldersAction,
} from "@/features/library/actions";
import { QrDetailClient } from "@/features/library/qr-detail-client";
import { parseAnalyticsRange } from "@/features/library/scan-stats";

export const dynamic = "force-dynamic";

export default async function QrDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { id } = await params;
  const { range: rangeParam } = await searchParams;
  const range = parseAnalyticsRange(rangeParam);

  const [qr, folders, stats] = await Promise.all([
    getSavedQrAction(id),
    listFoldersAction(),
    getQrScanStatsAction(id, range),
  ]);

  if (!qr.ok) notFound();

  return (
    <QrDetailClient
      item={qr.data}
      folders={folders.ok ? folders.data : []}
      stats={stats.ok ? stats.data : null}
      range={range}
      statsError={stats.ok ? null : stats.error}
    />
  );
}
