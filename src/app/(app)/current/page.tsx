import { ShelfPage } from "@/components/ShelfPage";

export const metadata = { title: "Currently Enjoying" };

export default async function CurrentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return (
    <ShelfPage
      title="Currently Enjoying"
      eyebrow="In progress"
      blurb="Everything you are part-way through, across games, series, books and every other medium. Paused entries stay here too, so nothing gets lost."
      statuses={["in_progress", "paused"]}
      basePath="/current"
      icon="play"
      emptyTitle="Nothing in progress"
      emptyText="Set an entry's status to in progress and it will appear here, with your progress tracked."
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
