import { notFound, redirect } from "next/navigation";
import { ItemEditor } from "@/components/ItemEditor";
import { getCurrentUser } from "@/lib/auth";
import { getCollections, getItem, getItems, itemCollectionIds } from "@/lib/store";

export const metadata = { title: "Edit entry" };

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const item = getItem(user.id, id);
  if (!item) notFound();

  const collections = getCollections(user.id);
  const franchiseOptions = getItems(user.id, { category: "franchises", limit: 500 }).items
    .filter((entry) => entry.id !== item.id)
    .map((entry) => ({ id: entry.id, title: entry.title }));

  return (
    <ItemEditor
      mode="edit"
      item={item}
      collections={collections}
      initialCollectionIds={itemCollectionIds(user.id, item.id)}
      franchiseOptions={franchiseOptions}
    />
  );
}
