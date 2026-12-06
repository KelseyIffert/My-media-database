import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { EmptyState } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { getAllItems, getOverview, getRatingHistogram, getTopCreators, getTopGenres } from "@/lib/store";

export const metadata = { title: "My Taste Profile" };

export default async function TastePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = getAllItems(user.id);
  const overview = getOverview(items);
  const genres = getTopGenres(items, 8);
  const creators = getTopCreators(items, 8);
  const histogram = getRatingHistogram(items);
  const rated = items.filter((item) => typeof item.rating === "number");
  const favorites = items.filter((item) => item.favorite);
  const maxHist = Math.max(...histogram.map((h) => h.count), 1);

  const categoryAverages = CATEGORIES.map((cat) => {
    const list = items.filter((item) => item.category === cat.slug && typeof item.rating === "number");
    return {
      cat,
      count: list.length,
      average: list.length
        ? Math.round((list.reduce((sum, item) => sum + (item.rating ?? 0), 0) / list.length) * 10) / 10
        : null,
    };
  })
    .filter((row) => row.count > 0 && row.average !== null)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0));

  const tagCounts = new Map<string, number>();
  for (const item of favorites.length ? favorites : items) {
    for (const tag of item.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxTag = topTags[0]?.[1] ?? 1;

  const favoriteGenres = new Map<string, number>();
  for (const item of favorites) {
    for (const genre of item.genres) favoriteGenres.set(genre, (favoriteGenres.get(genre) ?? 0) + 1);
  }
  const topFavoriteGenres = [...favoriteGenres.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxFavoriteGenre = topFavoriteGenres[0]?.[1] ?? 1;

  const statusCounts = [
    { label: "Completed", value: items.filter((i) => i.status === "completed").length, color: "#14b8a6" },
    { label: "In progress", value: items.filter((i) => i.status === "in_progress").length, color: "#3b82f6" },
    { label: "Wishlist", value: items.filter((i) => i.status === "wishlist").length, color: "#8b5cf6" },
    { label: "Paused", value: items.filter((i) => i.status === "paused").length, color: "#94a3b8" },
    { label: "Dropped", value: items.filter((i) => i.status === "dropped").length, color: "#c53b3b" },
    { label: "Not started", value: items.filter((i) => i.status === "unstarted").length, color: "#475569" },
  ];

  const favoriteRatio = overview.total ? Math.round((favorites.length / overview.total) * 100) : 0;
  const highestRated = [...rated].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 5);

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Your identity</div>
          <h1 className="page-title">My Taste Profile</h1>
          <p className="page-sub">
            Built entirely from your ratings, favorites and tags. The more you record, the sharper it becomes.
          </p>
        </div>
      </div>

      {rated.length === 0 ? (
        <EmptyState
          title="Your taste profile needs ratings"
          text="Rate a handful of entries from 1 to 10. Everything on this page is derived from those scores and your favorites."
          actionHref="/search"
          actionLabel="Find something to rate"
          icon="sparkles"
        />
      ) : (
        <>
          <div className="stat-grid" style={{ marginBottom: 18 }}>
            <div className="stat" style={{ "--accent": "#5eead4" } as CSSProperties}>
              <div className="stat-label">Average score</div>
              <div className="stat-value">{overview.averageRating}</div>
              <div className="stat-note">across {rated.length} rated entries</div>
            </div>
            <div className="stat" style={{ "--accent": "#e05252" } as CSSProperties}>
              <div className="stat-label">Favorites</div>
              <div className="stat-value">{favorites.length}</div>
              <div className="stat-note">{favoriteRatio}% of your library</div>
            </div>
            <div className="stat" style={{ "--accent": "#8b5cf6" } as CSSProperties}>
              <div className="stat-label">Most loved medium</div>
              <div className="stat-value" style={{ fontSize: 19 }}>
                {categoryAverages[0]?.cat.name ?? "—"}
              </div>
              <div className="stat-note">
                {categoryAverages[0] ? `${categoryAverages[0].average}/10 average` : "rate entries to find out"}
              </div>
            </div>
            <div className="stat" style={{ "--accent": "#3b82f6" } as CSSProperties}>
              <div className="stat-label">Graded 9 or 10</div>
              <div className="stat-value">{rated.filter((i) => (i.rating ?? 0) >= 9).length}</div>
              <div className="stat-note">standout experiences</div>
            </div>
          </div>

          <div className="dash-grid">
            <section className="panel span-7">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">The genres that define you</h2>
                  <p className="panel-sub">Ranked by how often they appear in your library.</p>
                </div>
              </div>
              <div className="panel-body">
                {genres.length ? (
                  <div className="bar-list">
                    {genres.map((genre) => (
                      <div className="bar-row" key={genre.name}>
                        <span className="bar-name">{genre.name}</span>
                        <span className="bar-track">
                          <span
                            className="bar-fill"
                            style={{ width: `${(genre.count / (genres[0]?.count ?? 1)) * 100}%` }}
                          />
                        </span>
                        <span className="bar-value">
                          {genre.averageRating ? `${genre.averageRating}/10` : `${genre.count}`}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: 12.5, color: "var(--dim)" }}>Add genres to your entries to see this.</p>
                )}
              </div>
            </section>

            <section className="panel span-5">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">What your favorites share</h2>
                  <p className="panel-sub">{favorites.length ? "Genres on your starred entries." : "Genres across your library (no favorites yet)."}</p>
                </div>
              </div>
              <div className="panel-body">
                {topFavoriteGenres.length ? (
                  <div className="bar-list">
                    {topFavoriteGenres.map(([genre, count]) => (
                      <div className="bar-row" key={genre}>
                        <span className="bar-name">{genre}</span>
                        <span className="bar-track">
                          <span className="bar-fill" style={{ width: `${(count / maxFavoriteGenre) * 100}%` }} />
                        </span>
                        <span className="bar-value">{count}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: 12.5, color: "var(--dim)" }}>Add genres and favorites to reveal this.</p>
                )}
              </div>
            </section>

            <section className="panel span-6">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">Rating habits</h2>
                  <p className="panel-sub">Where your scores cluster.</p>
                </div>
              </div>
              <div className="panel-body">
                <div className="histogram">
                  {histogram.map((bucket) => (
                    <div className="hist-bar" key={bucket.score}>
                      <div
                        className="hist-col"
                        style={{ height: `${Math.max(3, (bucket.count / maxHist) * 100)}%` }}
                        title={`${bucket.count} rated ${bucket.score}`}
                      />
                      <span className="hist-label">{bucket.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="panel span-6">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">How you finish things</h2>
                  <p className="panel-sub">Your status mix across all media.</p>
                </div>
              </div>
              <div className="panel-body">
                <div className="bar-list">
                  {statusCounts
                    .filter((row) => row.value > 0)
                    .map((row) => (
                      <div className="bar-row" key={row.label} style={{ "--accent": row.color } as CSSProperties}>
                        <span className="bar-name">{row.label}</span>
                        <span className="bar-track">
                          <span
                            className="bar-fill"
                            style={{ width: `${Math.max(3, (row.value / Math.max(items.length, 1)) * 100)}%` }}
                          />
                        </span>
                        <span className="bar-value">{row.value}</span>
                      </div>
                    ))}
                </div>
              </div>
            </section>

            <section className="panel span-5">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">Your highest rated</h2>
                  <p className="panel-sub">The top of your scale.</p>
                </div>
              </div>
              <div className="panel-body">
                <div className="mini-list">
                  {highestRated.map((item) => (
                    <Link href={`/items/${item.id}`} className="row-item" key={item.id}>
                      <span className="row-item-main">
                        <span className="row-item-title">{item.title}</span>
                        <span className="row-item-meta">{item.genres.slice(0, 2).join(" · ")}</span>
                      </span>
                      <span className="rating-badge" style={{ position: "static" }}>
                        {item.rating?.toFixed(1)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            <section className="panel span-7">
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">Creators you return to</h2>
                  <p className="panel-sub">Directors, authors, studios and artists.</p>
                </div>
              </div>
              <div className="panel-body">
                {creators.length ? (
                  <div className="bar-list">
                    {creators.map((creator) => (
                      <div className="bar-row" key={creator.name}>
                        <span className="bar-name">{creator.name}</span>
                        <span className="bar-track">
                          <span
                            className="bar-fill"
                            style={{ width: `${(creator.count / (creators[0]?.count ?? 1)) * 100}%` }}
                          />
                        </span>
                        <span className="bar-value">{creator.count}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: 12.5, color: "var(--dim)" }}>Add creators to see who shapes your taste.</p>
                )}
              </div>
            </section>

            {topTags.length ? (
              <section className="panel span-12">
                <div className="panel-head">
                  <div>
                    <h2 className="panel-title">The words you use</h2>
                    <p className="panel-sub">Tags you apply most often to favorites.</p>
                  </div>
                </div>
                <div className="panel-body">
                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    {topTags.map(([tag, count]) => (
                      <span
                        className="badge badge-purple"
                        key={tag}
                        style={{ fontSize: 12, padding: `${5 + (count / maxTag) * 4}px 11px` }}
                      >
                        {tag}
                        <span style={{ opacity: 0.65 }}>{count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
