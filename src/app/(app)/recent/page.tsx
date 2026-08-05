import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryEmptyState } from "@/features/library/library-empty-state";
import { LibraryManager } from "@/features/library/library-manager";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function RecentPage() {
  if (!isSupabaseConfigured()) {
    return (
      <LibraryEmptyState
        title="Connect Supabase to view recent codes"
        description="Add your project keys to sync recently generated QR codes to your account."
      />
    );
  }

  const [items, folders, tags] = await Promise.all([
    listSavedQrCodesAction({ archived: "active", limit: 40, sort: "updated" }),
    listFoldersAction(),
    listAllTagsAction(),
  ]);

  return (
    <LibraryManager
      title="Recently Generated"
      description="Your newest saved codes, newest first."
      preset="recent"
      initialItems={items.ok ? items.data : []}
      folders={folders.ok ? folders.data : []}
      tags={tags.ok ? tags.data : []}
    />
  );
}
