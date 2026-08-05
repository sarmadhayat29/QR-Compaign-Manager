import {
  listAllTagsAction,
  listFoldersAction,
  listSavedQrCodesAction,
} from "@/features/library/actions";
import { LibraryManager } from "@/features/library/library-manager";

export const dynamic = "force-dynamic";

export default async function RecentPage() {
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
