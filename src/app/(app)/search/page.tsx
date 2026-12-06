import Link from "next/link";
import { redirect } from "next/navigation";
import { FilterBar } from "@/components/FilterBar";
import { Icon } from "@/components/Icons";
import { EmptyState, MediaCollection } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { LIBRARY_CATEGORIES } from "@/lib/categories";
import { getFilterOptions, getItems } from "@/lib/store";

export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const q = one(sp.q) ?? "";
  const category = one(sp.category);
  const filters = {
    q,
    category,
    genre: one(sp.genre),
    creator: one(sp.creator),
    yearFrom: one(sp.yearFrom) ? Number(one(sp.yearFrom)) : undefined,
    yearTo: one(sp.yearTo) ? Number(one(sp.yearTo)) : undefined,
    franchise: one(sp.franchise),
    minRating: one(sp.minRating) ? Number(one(sp.minRating)) : undefined,
    owned: one(sp.owned) === "1",
    favorite: one(sp.fav) === "1",
    status: one(sp.status),
    sort: one(sp.sort),
    limit: 500,
  };

  const { items, total } = getItems(user.id, filters);
  const options = getFilterOptions(user.id);
  const view = one(sp.view) === "list" ? "list" : "grid";
  const filtered = Boolean(
    filters.genre || filters.creator || filters.category || filters.status || filters.owned || filters.favorite || filters.minRating || filters.yearFrom || filters.yearTo || filters.franchise,
  );

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Universal search</div>
          <h1 className="page-title">{q ? `Results for “${q}”` : "Search your universe"}</h1>
          <p className="page-sub">
            Titles, creators, notes, tags and publishers across all {LIBRARY_CATEGORIES.length} media types and your
            franchises.
          </p>
        </div>
        <div className="page-actions">
          <Link href="/items/new" className="btn btn-primary btn-sm">
            <Icon name="plus" size={14} />
            Add entry
          </Link>
        </div>
      </div>

      <FilterBar
        options={options}
        basePath="/search"
        showCategoryFilter
        categories={LIBRARY_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name }))}
      />

      <p style={{ fontSize: 12, color: "var(--dim)", margin: "0 2px 14px" }}>
        {total} {total === 1 ? "result" : "results"}
        {filtered ? " after filters" : q ? "" : " in your library"}
      </p>

      {items.length ? (
        <MediaCollection items={items} view={view} />
      ) : (
        <EmptyState
          title={q || filtered ? "Nothing matched" : "Your library is empty"}
          text={
            q || filtered
              ? "Try a shorter phrase, another spelling, or remove a filter. Search also looks inside your notes and tags."
              : "Add your first entry and it becomes searchable across every field, including personal notes."
          }
          actionHref={q || filtered ? "/search" : "/items/new"}
          actionLabel={q || filtered ? "Reset search" : "Add your first entry"}
          icon="search"
        />
      )}
    </>
  );
}
