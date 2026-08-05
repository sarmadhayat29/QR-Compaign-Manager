import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryManager } from "@/features/library/library-manager";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  const [items, folders, tags] = await Promise.all([
    listSavedQrCodesAction({
      downloadedOnly: true,
      archived: "active",
      sort: "downloads",
    }),
    listFoldersAction(),
    listAllTagsAction(),
  ]);

  return (
    <LibraryManager
      title="Downloads"
      description="Saved codes you’ve exported at least once from your library."
      preset="downloads"
      initialItems={items.ok ? items.data : []}
      folders={folders.ok ? folders.data : []}
      tags={tags.ok ? tags.data : []}
    />
  );
}
