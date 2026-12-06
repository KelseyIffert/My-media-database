import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { EmptyState } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { percent } from "@/lib/format";
import {
  getAllItems,
  getConsumptionTotals,
  getOverview,
  getRatingHistogram,
  getTopCreators,
  getTopGenres,
  getYearHistogram,
} from "@/lib/store";

export const metadata = { title: "Statistics" };

export default async function StatisticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = getAllItems(user.id);
  if (!items.length) {
    return (
      <>
        <div className="page-head">
          <div className="page-head-main">
            <div className="eyebrow">Insight</div>
            <h1 className="page-title">Statistics</h1>
            <p className="page-sub">Numbers calculated from your own records — no external data, no guesses.</p>
          </div>
        </div>
        <EmptyState
          title="Nothing to measure yet"
          text="Add a few entries and your statistics appear here automatically: completion rates, ratings, genres, hours and years."
          actionHref="/items/new"
          actionLabel="Add an entry"
          icon="grid"
        />
      </>
    );
  }

  const overview = getOverview(items);
  const genres = getTopGenres(items, 10);
  const creators = getTopCreators(items, 8);
  const histogram = getRatingHistogram(items);
  const years = getYearHistogram(items);
  const consumption = getConsumptionTotals(items);
  const maxGenre = Math.max(...genres.map((g) => g.count), 1);
  const maxHist = Math.max(...histogram.map((h) => h.count), 1);
  const shownYears = years.slice(-22);
  const maxYear = Math.max(...shownYears.map((y) => y.count), 1);
  const mediaRows = overview.byCategory
    .filter((stat) => stat.total > 0)
    .map((stat) => {
      const list = items.filter((item) => item.category === stat.slug);
      const rated = list.filter((item) => typeof item.rating === "number");
      const avg = rated.length
        ? Math.round((rated.reduce((sum, item) => sum + (item.rating ?? 0), 0) / rated.length) * 10) / 10
        : null;
      return { ...stat, avg };
    });

  const completionRate = percent(overview.totalCompleted, overview.total);

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Insight</div>
          <h1 className="page-title">Statistics</h1>
          <p className="page-sub">
            A complete picture of {overview.total} entries, {overview.ratedCount} of them rated.
          </p>
        </div>
      </div>

      <div className="stat-grid" style={{ marginBottom: 18 }}>
        <div className="stat">
          <div className="stat-label">Total entries</div>
          <div className="stat-value">{overview.total}</div>
          <div className="stat-note">{mediaRows.length} media types</div>
        </div>
        <div className="stat" style={{ "--accent": "#14b8a6" } as CSSProperties}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{overview.totalCompleted}</div>
          <div className="stat-note">{completionRate}% completion rate</div>
        </div>
        <div className="stat" style={{ "--accent": "#3b82f6" } as CSSProperties}>
          <div className="stat-label">In progress</div>
          <div className="stat-value">{overview.totalInProgress}</div>
          <div className="stat-note">across every medium</div>
        </div>
        <div className="stat" style={{ "--accent": "#8b5cf6" } as CSSProperties}>
          <div className="stat-label">Owned</div>
          <div className="stat-value">{overview.totalOwned}</div>
          <div className="stat-note">{overview.total - overview.totalOwned} not owned</div>
        </div>
        <div className="stat" style={{ "--accent": "#e05252" } as CSSProperties}>
          <div className="stat-label">Favorites</div>
          <div className="stat-value">{overview.totalFavorites}</div>
          <div className="stat-note">{overview.totalWishlist} on wishlist</div>
        </div>
        <div className="stat" style={{ "--accent": "#5eead4" } as CSSProperties}>
          <div className="stat-label">Average rating</div>
          <div className="stat-value">{overview.averageRating ?? "—"}</div>
          <div className="stat-note">{overview.ratedCount} rated entries</div>
        </div>
      </div>

      <div className="dash-grid">
        <section className="panel span-12">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Across the mediums</h2>
              <p className="panel-sub">Ownership, completion and ratings per database.</p>
            </div>
          </div>
          <div className="panel-body">
            <div className="table-scroll">
              <table className="stat-table">
                <thead>
                  <tr>
                    <th>Medium</th>
                    <th className="num">Entries</th>
                    <th className="num">Owned</th>
                    <th className="num">Completed</th>
                    <th className="num">In progress</th>
                    <th className="num">Favorites</th>
                    <th className="num">Avg. rating</th>
                    <th style={{ minWidth: 140 }}>Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {mediaRows.map((row) => (
                    <tr key={row.slug}>
                      <td>
                        <Link href={`/library/${row.slug}`} style={{ color: row.accent }}>
                          {row.name}
                        </Link>
                      </td>
                      <td className="num">{row.total}</td>
                      <td className="num">{row.owned}</td>
                      <td className="num">{row.completed}</td>
                      <td className="num">{row.inProgress}</td>
                      <td className="num">{row.favorites}</td>
                      <td className="num">{row.avg ?? "—"}</td>
                      <td>
                        <div className="bar-track" style={{ height: 6 }}>
                          <div
                            className="bar-fill"
                            style={{
                              width: `${percent(row.completed, row.total)}%`,
                              "--accent": row.accent,
                            } as CSSProperties}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="table-hint">Swipe the table sideways to see owned, in-progress, favorites and average rating.</p>
          </div>
        </section>

        <section className="panel span-6">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Rating distribution</h2>
              <p className="panel-sub">How you score things, from 1 to 10.</p>
            </div>
          </div>
          <div className="panel-body">
            <div className="histogram">
              {histogram.map((bucket) => (
                <div className="hist-bar" key={bucket.score}>
                  <span style={{ fontSize: 10, color: "var(--dim)" }}>{bucket.count || ""}</span>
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
              <h2 className="panel-title">Releases by year</h2>
              <p className="panel-sub">When the things you love were made.</p>
            </div>
          </div>
          <div className="panel-body">
            {shownYears.length ? (
              <div className="histogram">
                {shownYears.map((year) => (
                  <div className="hist-bar" key={year.year}>
                    <div
                      className="hist-col"
                      style={{ height: `${Math.max(3, (year.count / maxYear) * 100)}%` }}
                      title={`${year.count} from ${year.year}`}
                    />
                    <span className="hist-label" style={{ transform: "rotate(-45deg)", transformOrigin: "center" }}>
                      {year.year.slice(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: "var(--dim)" }}>Add release dates to see the timeline.</p>
            )}
          </div>
        </section>

        <section className="panel span-6">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Top genres</h2>
              <p className="panel-sub">Across every medium in your library.</p>
            </div>
          </div>
          <div className="panel-body">
            {genres.length ? (
              <div className="bar-list">
                {genres.map((genre) => (
                  <div className="bar-row" key={genre.name}>
                    <span className="bar-name">{genre.name}</span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{ width: `${(genre.count / maxGenre) * 100}%` }} />
                    </span>
                    <span className="bar-value">{genre.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: "var(--dim)" }}>Add genres to any entry to see this ranking.</p>
            )}
          </div>
        </section>

        <section className="panel span-6">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Creators you follow</h2>
              <p className="panel-sub">The people behind the most entries.</p>
            </div>
          </div>
          <div className="panel-body">
            {creators.length ? (
              <div className="bar-list">
                {creators.map((creator) => (
                  <div className="bar-row" key={creator.name}>
                    <span className="bar-name">{creator.name}</span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{ width: `${(creator.count / creators[0].count) * 100}%` }} />
                    </span>
                    <span className="bar-value">{creator.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: "var(--dim)" }}>Add creators or authors to see this.</p>
            )}
          </div>
        </section>

        <section className="panel span-12">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Time & money in your records</h2>
              <p className="panel-sub">Calculated only from the fields you filled in.</p>
            </div>
          </div>
          <div className="panel-body">
            <div className="stat-grid">
              <div className="stat">
                <div className="stat-label">Hours played</div>
                <div className="stat-value">{consumption.hoursPlayed}</div>
                <div className="stat-note">from game records</div>
              </div>
              <div className="stat">
                <div className="stat-label">Pages read</div>
                <div className="stat-value">{consumption.pagesRead}</div>
                <div className="stat-note">completed books</div>
              </div>
              <div className="stat">
                <div className="stat-label">Episodes logged</div>
                <div className="stat-value">{consumption.episodesWatched}</div>
                <div className="stat-note">series and anime progress</div>
              </div>
              <div className="stat">
                <div className="stat-label">Film runtime</div>
                <div className="stat-value">{Math.round(consumption.runtimeMinutes / 60)}h</div>
                <div className="stat-note">movies and documentaries</div>
              </div>
              <div className="stat">
                <div className="stat-label">Collectible value</div>
                <div className="stat-value">${consumption.collectibleValue}</div>
                <div className="stat-note">self-estimated</div>
              </div>
              <div className="stat">
                <div className="stat-label">Wishlist</div>
                <div className="stat-value">{overview.totalWishlist}</div>
                <div className="stat-note">still to experience</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <p style={{ fontSize: 11.5, color: "var(--dim)", marginTop: 20 }}>
        {items.length} entries across{" "}
        {CATEGORIES.filter((cat) => items.some((item) => item.category === cat.slug)).length} of {CATEGORIES.length}{" "}
        available media types.
      </p>
    </>
  );
}
