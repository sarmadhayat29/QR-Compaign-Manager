import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryManager } from "@/features/library/library-manager";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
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
