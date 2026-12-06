import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FilterBar } from "@/components/FilterBar";
import { Icon } from "@/components/Icons";
import { EmptyState, MediaCollection } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { getFilterOptions, getFranchiseMembers, getItems } from "@/lib/store";
import type { MediaItem } from "@/lib/types";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) notFound();
  const sp = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const filters = {
    category,
    q: one(sp.q),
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
  const options = getFilterOptions(user.id, category);
  const view = one(sp.view) === "list" ? "list" : "grid";
  const hasFilters = Boolean(
    filters.q || filters.genre || filters.creator || filters.franchise || filters.status || filters.owned || filters.favorite || filters.minRating || filters.yearFrom || filters.yearTo,
  );

  let franchiseMembers: Map<string, MediaItem[]> | null = null;
  if (category === "franchises" && items.length) {
    franchiseMembers = new Map(
      items.map((franchise) => [franchise.id, getFranchiseMembers(user.id, franchise.id)]),
    );
  }

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">
            <span style={{ color: cat.accent }}>{cat.monogram}</span> Library
          </div>
          <h1 className="page-title">{cat.name}</h1>
          <p className="page-sub">{cat.blurb}</p>
        </div>
        <div className="page-actions">
          <Link href={`/items/new?category=${cat.slug}`} className="btn btn-primary btn-sm">
            <Icon name="plus" size={14} />
            Add {cat.singular.toLowerCase()}
          </Link>
        </div>
      </div>

      <FilterBar
        options={options}
        basePath={`/library/${category}`}
        showFranchise={category !== "franchises"}
      />

      <p style={{ fontSize: 12, color: "var(--dim)", margin: "0 2px 14px" }}>
        {total} {total === 1 ? "entry" : "entries"}
        {hasFilters ? " matching your filters" : ""}
      </p>

      {items.length ? (
        <>
          <MediaCollection items={items} view={view} />
          {franchiseMembers ? (
            <div style={{ marginTop: 30 }}>
              <div className="section-head">
                <h2>Linked entries</h2>
                <span className="sub">Media assigned to each franchise or universe</span>
              </div>
              <div className="dash-grid">
                {items.map((franchise) => {
                  const members = franchiseMembers?.get(franchise.id) ?? [];
                  return (
                    <section className="panel span-6" key={franchise.id}>
                      <div className="panel-head">
                        <div>
                          <h3 className="panel-title">{franchise.title}</h3>
                          <p className="panel-sub">
                            {members.length} {members.length === 1 ? "linked entry" : "linked entries"}
                          </p>
                        </div>
                        <Link href={`/items/${franchise.id}`} className="panel-link">
                          Open
                          <Icon name="chevronRight" size={13} />
                        </Link>
                      </div>
                      <div className="panel-body">
                        {members.length ? (
                          <div className="list-tags" style={{ maxHeight: "none" }}>
                            {members.slice(0, 12).map((member) => (
                              <Link key={member.id} href={`/items/${member.id}`} className="tag">
                                {member.title}
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                            Set a franchise on any entry to connect it to this universe.
                          </p>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title={hasFilters ? "No entries match those filters" : `Your ${cat.name.toLowerCase()} shelf is empty`}
          text={
            hasFilters
              ? "Try widening the release year, rating or status filters."
              : `Add your first ${cat.singular.toLowerCase()}. Only you decide what belongs here — nothing is imported automatically.`
          }
          actionHref={hasFilters ? `/library/${category}` : `/items/new?category=${cat.slug}`}
          actionLabel={hasFilters ? "Clear filters" : `Add ${cat.singular.toLowerCase()}`}
          icon="grid"
        />
      )}

      <p style={{ fontSize: 11.5, color: "var(--dim)", marginTop: 26 }}>
        Other shelves:{" "}
        {CATEGORIES.filter((c) => c.slug !== category)
          .slice(0, 5)
          .map((c) => (
            <Link key={c.slug} href={`/library/${c.slug}`} style={{ color: "var(--muted)", marginRight: 10 }}>
              {c.name}
            </Link>
          ))}
      </p>
    </>
  );
}
