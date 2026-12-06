import { ShelfPage } from "@/components/ShelfPage";

export const metadata = { title: "Wishlist" };

export default async function WishlistPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return (
    <ShelfPage
      title="Wishlist"
      eyebrow="Wanted"
      blurb="The things you intend to experience. Add a release date to any wishlist entry and it also appears on your release calendar."
      statuses={["wishlist"]}
      basePath="/wishlist"
      icon="heart"
      emptyTitle="Your wishlist is empty"
      emptyText="Mark an entry as wishlist to keep it in one place until you're ready for it."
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
