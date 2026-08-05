import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryEmptyState } from "@/features/library/library-empty-state";
import { LibraryManager } from "@/features/library/library-manager";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <LibraryEmptyState
        title="Connect Supabase to track downloads"
        description="Add your project keys to see saved codes you’ve exported from your library."
      />
    );
  }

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
