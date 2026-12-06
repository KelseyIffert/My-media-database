import { redirect } from "next/navigation";
import { ItemEditor } from "@/components/ItemEditor";
import { getCurrentUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { getCollections, getItems } from "@/lib/store";

export const metadata = { title: "Add entry" };

export default async function NewItemPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const raw = Array.isArray(sp.category) ? sp.category[0] : sp.category;
  const preset = raw && getCategory(raw) ? raw : "games";

  const collections = getCollections(user.id);
  const franchiseOptions = getItems(user.id, { category: "franchises", limit: 500 }).items.map((item) => ({
    id: item.id,
    title: item.title,
  }));

  return (
    <>
      <ItemEditor
        mode="create"
        collections={collections}
        franchiseOptions={franchiseOptions}
        presetCategory={preset}
      />
    </>
  );
}
