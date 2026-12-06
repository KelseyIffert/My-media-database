import { ShelfPage } from "@/components/ShelfPage";

export const metadata = { title: "Completed" };

export default async function CompletedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return (
    <ShelfPage
      title="Completed"
      eyebrow="Finished"
      blurb="Everything you have finished, watched, read or played through — the record of what you actually experienced."
      statuses={["completed"]}
      basePath="/completed"
      icon="check"
      emptyTitle="Nothing completed yet"
      emptyText="When you finish an entry, set its status to completed. It will be filed here with the date."
      query={{
        q: one(sp.q),
        genre: one(sp.genre),
        creator: one(sp.creator),
        sort: one(sp.sort),
        view: one(sp.view),
        category: one(sp.category),
        minRating: one(sp.minRating),
        owned: one(sp.owned),
        fav: one(sp.fav),
        yearFrom: one(sp.yearFrom),
        yearTo: one(sp.yearTo),
        franchise: one(sp.franchise),
      }}
    />
  );
}
