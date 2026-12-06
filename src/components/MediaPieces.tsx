import Link from "next/link";
import type { CSSProperties } from "react";
import { STATUS_LABEL, getCategory } from "@/lib/categories";
import type { MediaItem } from "@/lib/types";
import { initials, yearOf } from "@/lib/format";
import { Icon } from "./Icons";

export function statusText(item: MediaItem): string {
  const cat = getCategory(item.category);
  if (item.status === "in_progress") return cat?.playingWord ?? "In progress";
  if (item.status === "completed") return cat?.finishedWord ?? "Completed";
  return STATUS_LABEL[item.status] ?? "Not started";
}

export function coverUrl(item: MediaItem): string | null {
  return item.cover ?? null;
}

export function Poster({ item, className = "poster" }: { item: MediaItem; className?: string }) {
  const cat = getCategory(item.category);
  return (
    <div className={className}>
      {item.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.cover} alt={`${item.title} cover artwork`} loading="lazy" />
      ) : (
        <div className="poster-fallback" aria-hidden="true">
          <span className="poster-mono">{initials(item.title)}</span>
        </div>
      )}
      <div className="poster-top">
        {item.favorite ? (
          <span className="fav-badge" title="Favorite">
            <Icon name="heart" size={13} fill="currentColor" />
          </span>
        ) : null}
        {typeof item.rating === "number" ? (
          <span className="rating-badge" title={`Your rating: ${item.rating}/10`}>
            <Icon name="star" size={10} fill="currentColor" />
            {item.rating.toFixed(1)}
          </span>
        ) : null}
      </div>
      {item.status !== "unstarted" ? (
        <div className="poster-bottom">
          <span className={`pill pill-${item.status}`}>{statusText(item)}</span>
        </div>
      ) : null}
    </div>
  );
}

export function MediaCard({ item }: { item: MediaItem }) {
  const cat = getCategory(item.category);
  const meta = [yearOf(item.release_date), item.genres[0], cat?.name].filter(Boolean).join(" · ");
  return (
    <Link
      href={`/items/${item.id}`}
      className={`media-card${item.favorite ? " is-favorite" : ""}`}
      style={{ "--accent": cat?.accent ?? "#8b5cf6" } as CSSProperties}
      title={item.title}
    >
      <Poster item={item} />
      <div className="card-body">
        <div className="card-title">{item.title}</div>
        <div className="card-meta">{meta}</div>
      </div>
    </Link>
  );
}

export function MediaRow({ item }: { item: MediaItem }) {
  const cat = getCategory(item.category);
  const meta = [yearOf(item.release_date), item.creators[0], cat?.name].filter(Boolean).join(" · ");
  return (
    <Link
      href={`/items/${item.id}`}
      className="list-row"
      style={{ "--accent": cat?.accent ?? "#8b5cf6" } as CSSProperties}
    >
      <span className="thumb">
        {item.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.cover} alt="" loading="lazy" />
        ) : (
          initials(item.title)
        )}
      </span>
      <span style={{ minWidth: 0 }}>
        <span className="list-title">
          <span>{item.title}</span>
          {item.favorite ? (
            <span style={{ color: "#e05252", display: "inline-flex" }}>
              <Icon name="heart" size={11} fill="currentColor" />
            </span>
          ) : null}
        </span>
        <span className="list-meta">{meta}</span>
      </span>
      <span className="list-tags">
        {item.tags.slice(0, 3).map((tag) => (
          <span className="tag" key={tag}>
            {tag}
          </span>
        ))}
      </span>
      <span className={`list-rating${typeof item.rating === "number" ? "" : " empty"}`}>
        {typeof item.rating === "number" ? item.rating.toFixed(1) : "—"}
      </span>
      <span className="list-status">
        <span className={`pill pill-${item.status}`}>{statusText(item)}</span>
      </span>
      <span className="list-actions">
        <span className="icon-btn" aria-hidden="true">
          <Icon name="chevronRight" size={15} />
        </span>
      </span>
    </Link>
  );
}

export function MediaCollection({
  items,
  view = "grid",
}: {
  items: MediaItem[];
  view?: "grid" | "list";
}) {
  if (view === "list") {
    return (
      <div className="list">
        <div className="list-head">
          <span />
          <span>Title</span>
          <span>Tags</span>
          <span style={{ textAlign: "right" }}>Rating</span>
          <span style={{ textAlign: "right" }}>Status</span>
          <span />
        </div>
        {items.map((item) => (
          <MediaRow key={item.id} item={item} />
        ))}
      </div>
    );
  }
  return (
    <div className="media-grid">
      {items.map((item) => (
        <MediaCard key={item.id} item={item} />
      ))}
    </div>
  );
}

export function MiniShelf({ items }: { items: MediaItem[] }) {
  return (
    <div className="mini-row">
      {items.map((item) => (
        <MediaCard key={item.id} item={item} />
      ))}
    </div>
  );
}

export function SmallRow({
  item,
  side,
  sub,
}: {
  item: MediaItem;
  side?: string;
  sub?: string;
}) {
  const cat = getCategory(item.category);
  const meta =
    sub ??
    [yearOf(item.release_date), item.genres[0], cat?.name].filter(Boolean).join(" · ");
  return (
    <Link href={`/items/${item.id}`} className="row-item">
      <span className="thumb" style={{ "--accent": cat?.accent ?? "#8b5cf6" } as CSSProperties}>
        {item.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.cover} alt="" loading="lazy" />
        ) : (
          initials(item.title)
        )}
      </span>
      <span className="row-item-main">
        <span className="row-item-title">{item.title}</span>
        <span className="row-item-meta">{meta}</span>
      </span>
      {side ? <span className="row-item-side">{side}</span> : null}
    </Link>
  );
}

export function EmptyState({
  title,
  text,
  actionHref,
  actionLabel,
  icon = "sparkles",
}: {
  title: string;
  text: string;
  actionHref?: string;
  actionLabel?: string;
  icon?: "sparkles" | "heart" | "layers" | "grid" | "search" | "calendar" | "star" | "database" | "play" | "check";
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={20} />
      </div>
      <div className="empty-title">{title}</div>
      <p className="empty-text">{text}</p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className="btn btn-primary btn-sm">
          <Icon name="plus" size={14} />
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
