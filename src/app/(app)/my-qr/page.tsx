import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryManager } from "@/features/library/library-manager";
import { isSupabaseConfigured } from "@/lib/env";
import { LibraryEmptyState } from "@/features/library/library-empty-state";

export const dynamic = "force-dynamic";

export default async function MyQrPage() {
  if (!isSupabaseConfigured()) {
    return (
      <LibraryEmptyState
        title="Connect Supabase to manage QR codes"
        description="Add your project keys to enable the library, folders, tags, and account sync."
      />
    );
  }

  const [items, folders, tags] = await Promise.all([
    listSavedQrCodesAction({ archived: "all", limit: 200 }),
    listFoldersAction(),
    listAllTagsAction(),
  ]);

  return (
    <LibraryManager
      title="My QR Codes"
      description="Preview, download, track, and edit each saved QR. Dynamic codes can change destination; static codes cannot."
      preset="all"
      initialItems={items.ok ? items.data : []}
      folders={folders.ok ? folders.data : []}
      tags={tags.ok ? tags.data : []}
    />
  );
}
