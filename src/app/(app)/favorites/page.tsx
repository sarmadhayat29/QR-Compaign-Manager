import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryEmptyState } from "@/features/library/library-empty-state";
import { LibraryManager } from "@/features/library/library-manager";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  if (!isSupabaseConfigured()) {
    return (
      <LibraryEmptyState
        title="Connect Supabase to view favorites"
        description="Add your project keys to enable starred QR codes and account sync."
      />
    );
  }

  const [items, folders, tags] = await Promise.all([
    listSavedQrCodesAction({ favoritesOnly: true, archived: "active" }),
    listFoldersAction(),
    listAllTagsAction(),
  ]);

  return (
    <LibraryManager
      title="Favorites"
      description="Starred QR codes for quick access."
      preset="favorites"
      initialItems={items.ok ? items.data : []}
      folders={folders.ok ? folders.data : []}
      tags={tags.ok ? tags.data : []}
    />
  );
}
