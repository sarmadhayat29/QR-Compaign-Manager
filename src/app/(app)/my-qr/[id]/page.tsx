import { notFound } from "next/navigation";
import {
  getSavedQrAction,
  listFoldersAction,
} from "@/features/library/actions";
import { QrDetailClient } from "@/features/library/qr-detail-client";

export const dynamic = "force-dynamic";

export default async function QrDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [qr, folders] = await Promise.all([
    getSavedQrAction(id),
    listFoldersAction(),
  ]);

  if (!qr.ok) notFound();

  return (
    <QrDetailClient
      item={qr.data}
      folders={folders.ok ? folders.data : []}
    />
  );
}
