import Link from "next/link";
import { redirect } from "next/navigation";
import { FilterBar } from "@/components/FilterBar";
import { EmptyState, MediaCollection } from "@/components/MediaPieces";
import { Icon } from "@/components/Icons";
import { getCurrentUser } from "@/lib/auth";
import { getFilterOptions, getItems } from "@/lib/store";

export interface ShelfQuery {
  q?: string;
  genre?: string;
  creator?: string;
  sort?: string;
  view?: string;
  category?: string;
  status?: string;
  minRating?: string;
  owned?: string;
  fav?: string;
  yearFrom?: string;
  yearTo?: string;
  franchise?: string;
}

export async function ShelfPage({
  title,
  eyebrow,
  blurb,
  statuses,
  query,
  basePath,
  icon = "heart",
  emptyTitle,
  emptyText,
}: {
  title: string;
  eyebrow: string;
  blurb: string;
  statuses: string[];
  basePath: string;
  query: ShelfQuery;
  icon?: "heart" | "play" | "check" | "sparkles";
  emptyTitle: string;
  emptyText: string;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const filters = {
    q: query.q,
    genre: query.genre,
    creator: query.creator,
    category: query.category,
    sort: query.sort,
    minRating: query.minRating ? Number(query.minRating) : undefined,
    owned: query.owned === "1",
    favorite: query.fav === "1",
    yearFrom: query.yearFrom ? Number(query.yearFrom) : undefined,
    yearTo: query.yearTo ? Number(query.yearTo) : undefined,
    franchise: query.franchise,
    limit: 500,
  };
  const all = getItems(user.id, filters).items;
  const items = all.filter((item) => statuses.includes(item.status));
  const options = getFilterOptions(user.id);
  const view = query.view === "list" ? "list" : "grid";

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub">{blurb}</p>
        </div>
        <div className="page-actions">
          <Link href="/items/new" className="btn btn-primary btn-sm">
            <Icon name="plus" size={14} />
            Add entry
          </Link>
        </div>
      </div>

      <FilterBar options={options} basePath={basePath} showFranchise />
      <ShelfCount count={items.length} />

      {items.length ? (
        <MediaCollection items={items} view={view} />
      ) : (
        <EmptyState
          title={emptyTitle}
          text={emptyText}
          actionHref="/items/new"
          actionLabel="Add an entry"
          icon={icon}
        />
      )}
    </>
  );
}

function ShelfCount({ count }: { count: number }) {
  return (
    <p style={{ fontSize: 12, color: "var(--dim)", margin: "0 2px 14px" }}>
      {count} {count === 1 ? "entry" : "entries"}
    </p>
  );
}
