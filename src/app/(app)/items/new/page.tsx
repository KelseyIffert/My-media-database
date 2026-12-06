import { redirect } from "next/navigation";
import { ItemEditor } from "@/components/ItemEditor";
import { getCurrentUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { classifyBarcode } from "@/lib/draft";
import { getCollections, getItems } from "@/lib/store";

export const metadata = { title: "Add entry" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewItemPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  const sp = await searchParams;

  const rawCategory = first(sp.category);
  const title = first(sp.title)?.slice(0, 240);
  const notes = first(sp.notes)?.slice(0, 4000);
  const scanned = first(sp.isbn) ? classifyBarcode(first(sp.isbn) ?? "") : null;
  const isbn = scanned?.kind === "isbn" ? scanned.code : undefined;
  const autoScan = first(sp.scan) === "1";

  if (!user) {
    const params = new URLSearchParams();
    if (rawCategory && getCategory(rawCategory)) params.set("category", rawCategory);
    if (title) params.set("title", title);
    if (notes) params.set("notes", notes);
    if (isbn) params.set("isbn", isbn);
    if (autoScan) params.set("scan", "1");
    const query = params.toString();
    redirect(`/login?next=${encodeURIComponent(`/items/new${query ? `?${query}` : ""}`)}`);
  }

  const preset = rawCategory && getCategory(rawCategory) ? rawCategory : isbn ? "books" : "games";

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
        initialDraft={{ title, notes, isbn }}
        autoScan={autoScan}
      />
    </>
  );
}
