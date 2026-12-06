import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardCustomizer } from "@/components/DashboardCustomizer";
import { Icon } from "@/components/Icons";
import { EmptyState, MiniShelf, SmallRow, statusText } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES, LIBRARY_CATEGORIES, getCategory } from "@/lib/categories";
import { formatDate, percent, progressLabel, timeAgo, truncate } from "@/lib/format";
import {
  getAllItems,
  getOverview,
  getPrefs,
  getRecommendations,
  getReleaseTimeline,
} from "@/lib/store";
import type { MediaItem } from "@/lib/types";

export const metadata = { title: "Dashboard" };

function Panel({
  title,
  subtitle,
  href,
  linkLabel,
  children,
  span,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
  span: string;
}) {
  return (
    <section className={`panel ${span}`}>
      <div className="panel-head">
        <div>
          <h2 className="panel-title">{title}</h2>
          {subtitle ? <p className="panel-sub">{subtitle}</p> : null}
        </div>
        {href ? (
          <Link href={href} className="panel-link">
            {linkLabel ?? "View all"}
            <Icon name="chevronRight" size={13} />
          </Link>
        ) : null}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = getAllItems(user.id);
  const overview = getOverview(items);
  const prefs = getPrefs(user.id);
  const recommendations = getRecommendations(items, 6);
  const timeline = getReleaseTimeline(items);
  const now = Date.now();

  const inProgress = items
    .filter((i) => i.status === "in_progress")
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
  const recentlyAdded = [...items].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const recentlyCompleted = items
    .filter((i) => i.status === "completed")
    .sort((a, b) => (b.completed_at ?? b.updated_at).localeCompare(a.completed_at ?? a.updated_at))
    .slice(0, 5);
  const favorites = items
    .filter((i) => i.favorite)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 8);
  const upcoming = items
    .filter((i) => i.release_date && new Date(i.release_date).getTime() > now)
    .sort((a, b) => (a.release_date ?? "").localeCompare(b.release_date ?? ""))
    .slice(0, 5);
  const wishlist = items.filter((i) => i.status === "wishlist");

  const firstName = user.name.split(" ")[0] || "there";
  const activeCategories = overview.byCategory.filter((c) => c.total > 0).length;

  const widgets: Record<string, { span: string; node: React.ReactNode }> = {
    stats: {
      span: "span-12",
      node: (
        <div className="stat-grid">
          <Link href="/search" className="stat">
            <div className="stat-label">Total entries</div>
            <div className="stat-value">{overview.total}</div>
            <div className="stat-note">
              {activeCategories ? `across ${activeCategories} media types` : "your archive starts here"}
            </div>
          </Link>
          <Link href="/library/games" className="stat" style={{ "--accent": "#8b5cf6" } as React.CSSProperties}>
            <div className="stat-label">Games owned</div>
            <div className="stat-value">{overview.gamesOwned}</div>
            <div className="stat-note">{overview.byCategory[0].total} tracked</div>
          </Link>
          <Link href="/library/movies" className="stat" style={{ "--accent": "#3b82f6" } as React.CSSProperties}>
            <div className="stat-label">Movies watched</div>
            <div className="stat-value">{overview.moviesWatched}</div>
            <div className="stat-note">marked complete</div>
          </Link>
          <Link href="/library/tv" className="stat" style={{ "--accent": "#14b8a6" } as React.CSSProperties}>
            <div className="stat-label">Series finished</div>
            <div className="stat-value">{overview.seriesWatched}</div>
            <div className="stat-note">{overview.byCategory[2].inProgress} in progress</div>
          </Link>
          <Link href="/library/anime" className="stat" style={{ "--accent": "#5eead4" } as React.CSSProperties}>
            <div className="stat-label">Anime watched</div>
            <div className="stat-value">{overview.animeWatched}</div>
            <div className="stat-note">{overview.byCategory[3].wishlist} on the wishlist</div>
          </Link>
          <Link href="/library/books" className="stat" style={{ "--accent": "#6366f1" } as React.CSSProperties}>
            <div className="stat-label">Books read</div>
            <div className="stat-value">{overview.booksRead}</div>
            <div className="stat-note">{overview.booksOwned} owned</div>
          </Link>
          <Link href="/completed" className="stat" style={{ "--accent": "#14b8a6" } as React.CSSProperties}>
            <div className="stat-label">Completed</div>
            <div className="stat-value">{overview.totalCompleted}</div>
            <div className="stat-note">{percent(overview.totalCompleted, overview.total)}% of library</div>
          </Link>
          <Link href="/wishlist" className="stat" style={{ "--accent": "#a78bfa" } as React.CSSProperties}>
            <div className="stat-label">Wishlist</div>
            <div className="stat-value">{overview.totalWishlist}</div>
            <div className="stat-note">{wishlist.length} waiting for you</div>
          </Link>
        </div>
      ),
    },
    inProgress: {
      span: "span-7",
      node: (
        <>
          {inProgress.length ? (
            inProgress.slice(0, 6).map((item) => {
              const progress = progressLabel(item);
              const total =
                item.progress_total ?? Number(item.extra.episodes ?? item.extra.pages ?? item.extra.chapters ?? 0);
              const current =
                item.progress_current ??
                Number(item.extra.currentEpisode ?? item.extra.currentPage ?? item.extra.currentChapter ?? 0);
              return (
                <div key={item.id} style={{ marginBottom: 6 }}>
                  <SmallRow
                    item={item}
                    side={progress || statusText(item)}
                    sub={[getCategory(item.category)?.name, item.creators[0]].filter(Boolean).join(" · ")}
                  />
                  {total > 0 && current > 0 ? (
                    <div className="progress-track" style={{ marginTop: -2, marginBottom: 8 }}>
                      <div className="progress-fill" style={{ width: `${percent(current, total)}%` }} />
                    </div>
                  ) : null}
                </div>
              );
            })
          ) : (
            <EmptyState
              title="Nothing in progress right now"
              text="Mark an entry as in progress and it will appear here with its progress."
              actionHref="/items/new"
              actionLabel="Add an entry"
              icon="play"
            />
          )}
        </>
      ),
    },
    recommended: {
      span: "span-5",
      node: (
        <>
          {recommendations.length ? (
            recommendations.map((rec) => (
              <SmallRow key={rec.item.id} item={rec.item} sub={rec.reasons[0] ?? "From your library"} />
            ))
          ) : (
            <EmptyState
              title="Your taste needs a few ratings"
              text="Rate or favorite a few entries and recommendations from your own library will appear here."
              actionHref="/recommendations"
              actionLabel="How it works"
              icon="sparkles"
            />
          )}
        </>
      ),
    },
    recentlyAdded: {
      span: "span-12",
      node: recentlyAdded.length ? (
        <MiniShelf items={recentlyAdded} />
      ) : (
        <EmptyState
          title="Your archive is empty"
          text="Add the first thing you love. Use the Add entry button and choose its medium."
          actionHref="/items/new"
          actionLabel="Add your first entry"
          icon="grid"
        />
      ),
    },
    recentlyCompleted: {
      span: "span-6",
      node: recentlyCompleted.length ? (
        recentlyCompleted.map((item) => (
          <SmallRow
            key={item.id}
            item={item}
            sub={`${getCategory(item.category)?.name ?? item.category} · finished ${timeAgo(item.completed_at)}`}
          />
        ))
      ) : (
        <EmptyState
          title="Nothing completed yet"
          text="When you finish something, set its status to completed."
          icon="check"
        />
      ),
    },
    upcoming: {
      span: "span-6",
      node: upcoming.length ? (
        upcoming.map((item) => (
          <SmallRow
            key={item.id}
            item={item}
            sub={`${getCategory(item.category)?.name ?? item.category} · ${formatDate(item.release_date)}`}
            side={formatDate(item.release_date)}
          />
        ))
      ) : (
        <EmptyState
          title="No dated releases ahead"
          text="Add a release date to wishlist entries and your calendar fills itself."
          actionHref="/release-calendar"
          actionLabel="Open calendar"
          icon="calendar"
        />
      ),
    },
    favorites: {
      span: "span-7",
      node: favorites.length ? (
        <MiniShelf items={favorites} />
      ) : (
        <EmptyState
          title="No favorites marked yet"
          text="Tap the heart on any entry to keep your personal favorites close."
          icon="heart"
        />
      ),
    },
    breakdown: {
      span: "span-5",
      node: (
        <div className="bar-list">
          {LIBRARY_CATEGORIES.filter((cat) => (overview.byCategory.find((c) => c.slug === cat.slug)?.total ?? 0) > 0).map(
            (cat) => {
              const stat = overview.byCategory.find((c) => c.slug === cat.slug)!;
              return (
                <Link
                  key={cat.slug}
                  href={`/library/${cat.slug}`}
                  className="bar-row"
                  style={{ "--accent": cat.accent } as React.CSSProperties}
                >
                  <span className="bar-name">{cat.name}</span>
                  <span className="bar-track">
                    <span
                      className="bar-fill"
                      style={{ width: `${Math.max(4, percent(stat.total, Math.max(overview.total, 1)))}%` }}
                    />
                  </span>
                  <span className="bar-value">{stat.total}</span>
                </Link>
              );
            },
          )}
          {items.length === 0 ? (
            <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
              A breakdown by medium appears as soon as you add entries.
            </p>
          ) : null}
        </div>
      ),
    },
  };

  return (
    <>
      <div className="hero fade-in">
        <div className="hero-inner">
          <div>
            <div className="eyebrow">Your universe</div>
            <h1 className="hero-title">Welcome back, {firstName}.</h1>
            <p className="hero-sub">
              {overview.total === 0
                ? "Your library is a blank canvas. Add the games, films, series, books and music that matter to you — nothing is pre-loaded."
                : `${overview.total} entries across ${activeCategories} media types. ${overview.totalInProgress} in progress, ${overview.totalWishlist} waiting on the wishlist, ${overview.totalCompleted} completed.`}
            </p>
          </div>
          <div className="hero-actions">
            <DashboardCustomizer initial={prefs.widgets} />
            <Link href="/items/new" className="btn btn-primary">
              <Icon name="plus" size={15} />
              Add entry
            </Link>
          </div>
        </div>
        <div className="hero-stats">
          <div>
            <div className="hero-stat-value">{overview.total}</div>
            <div className="hero-stat-label">Entries</div>
          </div>
          <div>
            <div className="hero-stat-value">{overview.totalOwned}</div>
            <div className="hero-stat-label">Owned</div>
          </div>
          <div>
            <div className="hero-stat-value">{overview.totalCompleted}</div>
            <div className="hero-stat-label">Completed</div>
          </div>
          <div>
            <div className="hero-stat-value">{upcoming.length}</div>
            <div className="hero-stat-label">Upcoming</div>
          </div>
          <div>
            <div className="hero-stat-value">{overview.averageRating ?? "—"}</div>
            <div className="hero-stat-label">Avg. rating</div>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="panel fade-in">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Start your universe in four steps</h2>
              <p className="panel-sub">Everything you add is private to your account and editable at any time.</p>
            </div>
          </div>
          <div className="panel-body">
            <div className="form-grid">
              <div>
                <h3 style={{ fontSize: 13.5, marginBottom: 4 }}>1. Pick a medium</h3>
                <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                  Each of the {CATEGORIES.length} categories has its own fields, from platforms and seasons to ISBNs
                  and collectible condition.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                  {CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/library/${cat.slug}`}
                      className="badge"
                      style={{ color: cat.accent, borderColor: `${cat.accent}44` }}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <h3 style={{ fontSize: 13.5, marginBottom: 4 }}>2. Describe it your way</h3>
                <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                  Add artwork, ratings, notes, tags, ownership and where it sits on your shelves. Autosave keeps
                  every change.
                </p>
              </div>
              <div>
                <h3 style={{ fontSize: 13.5, marginBottom: 4 }}>3. Connect the dots</h3>
                <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                  Link entries into franchises and group anything — across media types — into custom collections.
                </p>
              </div>
              <div>
                <h3 style={{ fontSize: 13.5, marginBottom: 4 }}>4. Watch your taste emerge</h3>
                <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                  Statistics, your taste profile and recommendations are calculated from your own ratings. No
                  invented ownership, ever.
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: 9, marginTop: 22, flexWrap: "wrap" }}>
              <Link href="/items/new" className="btn btn-primary">
                <Icon name="plus" size={15} />
                Add your first entry
              </Link>
              <Link href="/settings" className="btn btn-secondary">
                Load an example library instead
              </Link>
            </div>
            <p style={{ fontSize: 11.5, color: "var(--dim)", marginTop: 10 }}>
              Example data is optional, clearly labelled and can be wiped from Settings.
            </p>
          </div>
        </div>
      ) : (
        <div className="dash-grid">
          {prefs.widgets
            .filter((w) => w.visible)
            .map((widget) => {
              const config = widgets[widget.id];
              if (!config) return null;
              const titles: Record<string, { title: string; subtitle?: string; href?: string; link?: string }> = {
                stats: { title: "Library at a glance", subtitle: "Live totals from your own records." },
                inProgress: {
                  title: "Currently enjoying",
                  subtitle: "What you're in the middle of right now.",
                  href: "/current",
                  link: "All in progress",
                },
                recommended: {
                  title: "Recommended discoveries",
                  subtitle: "Derived from your highest ratings.",
                  href: "/recommendations",
                  link: "See all",
                },
                recentlyAdded: {
                  title: "Recently added",
                  subtitle: "The newest arrivals in your universe.",
                  href: "/search",
                  link: "Search library",
                },
                recentlyCompleted: {
                  title: "Recently completed",
                  subtitle: "Finished, and worth remembering.",
                  href: "/completed",
                  link: "All completed",
                },
                upcoming: {
                  title: "Upcoming releases",
                  subtitle: "From entries you gave a future date.",
                  href: "/release-calendar",
                  link: "Calendar",
                },
                favorites: {
                  title: "Personal favorites",
                  subtitle: "The ones you keep coming back to.",
                  href: "/search?fav=1",
                  link: "All favorites",
                },
                breakdown: {
                  title: "Library breakdown",
                  subtitle: "How your collection is spread.",
                  href: "/statistics",
                  link: "Statistics",
                },
              };
              const meta = titles[widget.id];
              return (
                <Panel
                  key={widget.id}
                  title={meta.title}
                  subtitle={meta.subtitle}
                  href={meta.href}
                  linkLabel={meta.link}
                  span={config.span}
                >
                  {config.node}
                </Panel>
              );
            })}
        </div>
      )}
    </>
  );
}
