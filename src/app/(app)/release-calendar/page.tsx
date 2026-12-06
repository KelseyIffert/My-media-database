import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { EmptyState, statusText } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { formatDate, initials, monthKey, yearOf } from "@/lib/format";
import { getAllItems } from "@/lib/store";
import type { MediaItem } from "@/lib/types";

export const metadata = { title: "Release Calendar" };

function groupByMonth(items: MediaItem[]): { label: string; items: MediaItem[] }[] {
  const map = new Map<string, MediaItem[]>();
  for (const item of items) {
    const label = monthKey(item.release_date);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(item);
  }
  return [...map.entries()].map(([label, list]) => ({ label, items: list }));
}

function CalendarRow({ item }: { item: MediaItem }) {
  const cat = getCategory(item.category);
  return (
    <Link href={`/items/${item.id}`} className="cal-item">
      <span className="cal-thumb" style={{ "--accent": cat?.accent } as CSSProperties}>
        {item.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.cover} alt="" loading="lazy" />
        ) : (
          initials(item.title)
        )}
      </span>
      <span className="cal-main">
        <span className="cal-title">{item.title}</span>
        <span className="cal-sub">
          {cat?.name} · {statusText(item)}
          {yearOf(item.release_date) ? ` · ${yearOf(item.release_date)}` : ""}
        </span>
      </span>
      <span className="cal-date">{formatDate(item.release_date)}</span>
    </Link>
  );
}

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = getAllItems(user.id);
  const today = new Date().toISOString().slice(0, 10);
  const dated = items.filter((item) => item.release_date);
  const upcoming = dated
    .filter((item) => (item.release_date ?? "") >= today)
    .sort((a, b) => (a.release_date ?? "").localeCompare(b.release_date ?? ""));
  const recent = dated
    .filter((item) => (item.release_date ?? "") < today)
    .sort((a, b) => (b.release_date ?? "").localeCompare(a.release_date ?? ""))
    .slice(0, 40);

  const upcomingGroups = groupByMonth(upcoming);
  const recentGroups = groupByMonth(recent);
  const nextUp = upcoming[0];

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Timeline</div>
          <h1 className="page-title">Release Calendar</h1>
          <p className="page-sub">
            Built from the release dates on your entries — upcoming releases first, then what has already arrived.
          </p>
        </div>
        <div className="page-actions">
          <span className="badge badge-teal">{upcoming.length} upcoming</span>
          <Link href="/items/new" className="btn btn-primary btn-sm">
            Add dated entry
          </Link>
        </div>
      </div>

      {dated.length === 0 ? (
        <EmptyState
          title="No release dates yet"
          text="Add a release date to any entry. Wishlist titles with future dates appear here as a personal release calendar."
          actionHref="/wishlist"
          actionLabel="Open wishlist"
          icon="calendar"
        />
      ) : (
        <>
          {nextUp ? (
            <div className="hero" style={{ marginBottom: 18 }}>
              <div className="hero-inner">
                <div>
                  <div className="eyebrow">Next up</div>
                  <h2 className="hero-title" style={{ fontSize: 24 }}>
                    {nextUp.title}
                  </h2>
                  <p className="hero-sub">
                    {getCategory(nextUp.category)?.name} · {formatDate(nextUp.release_date)} ·{" "}
                    {statusText(nextUp)}
                  </p>
                </div>
                <div className="hero-actions">
                  <Link href={`/items/${nextUp.id}`} className="btn btn-primary btn-sm">
                    Open entry
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          <div className="section-head">
            <h2>Upcoming releases</h2>
            <span className="sub">Grouped by month</span>
          </div>
          {upcomingGroups.length ? (
            <div className="calendar-grid">
              {upcomingGroups.map((group) => (
                <section className="panel" key={group.label}>
                  <div className="panel-head">
                    <div>
                      <h3 className="panel-title">{group.label}</h3>
                      <p className="panel-sub">
                        {group.items.length} {group.items.length === 1 ? "release" : "releases"}
                      </p>
                    </div>
                  </div>
                  <div className="panel-body" style={{ paddingTop: 8 }}>
                    {group.items.map((item) => (
                      <CalendarRow item={item} key={item.id} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="panel">
              <div className="panel-body">
                <p style={{ fontSize: 13, color: "var(--muted)" }}>
                  Nothing dated ahead. Give a wishlist entry a future release date and it will appear here.
                </p>
              </div>
            </div>
          )}

          {recentGroups.length ? (
            <>
              <div className="section-head">
                <h2>Already released</h2>
                <span className="sub">Most recent first</span>
              </div>
              <div className="calendar-grid">
                {recentGroups.map((group) => (
                  <section className="panel" key={group.label}>
                    <div className="panel-head">
                      <div>
                        <h3 className="panel-title">{group.label}</h3>
                        <p className="panel-sub">
                          {group.items.length} {group.items.length === 1 ? "entry" : "entries"}
                        </p>
                      </div>
                    </div>
                    <div className="panel-body" style={{ paddingTop: 8 }}>
                      {group.items.map((item) => (
                        <CalendarRow item={item} key={item.id} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          ) : null}
        </>
      )}
    </>
  );
}
