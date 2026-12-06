import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { DeleteButton, FavoriteButton, QuickStatus } from "@/components/ItemActions";
import { MiniShelf, Poster, statusText } from "@/components/MediaPieces";
import { Icon } from "@/components/Icons";
import { getCurrentUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { formatDate, percent, progressLabel, timeAgo, yearOf } from "@/lib/format";
import {
  getCollections,
  getFranchiseMembers,
  getItem,
  itemCollectionIds,
} from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Entry" };
  const item = getItem(user.id, id);
  return { title: item ? item.title : "Entry" };
}

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const item = getItem(user.id, id);
  if (!item) notFound();

  const cat = getCategory(item.category);
  const accent = cat?.accent ?? "#8b5cf6";
  const collectionIds = itemCollectionIds(user.id, item.id);
  const collections = getCollections(user.id).filter((collection) => collectionIds.includes(collection.id));
  const franchise = item.franchise_id ? getItem(user.id, item.franchise_id) : null;
  const members = item.category === "franchises" ? getFranchiseMembers(user.id, item.id) : [];

  const total =
    item.progress_total ??
    (Number(item.extra.episodes ?? item.extra.pages ?? item.extra.chapters ?? 0) || null);
  const current =
    item.progress_current ??
    (Number(item.extra.currentEpisode ?? item.extra.currentPage ?? item.extra.currentChapter ?? 0) || null);
  const progress = progressLabel(item);
  const specialFields = (cat?.fields ?? []).filter((field) => {
    const value = item.extra?.[field.key];
    return value !== undefined && value !== null && value !== "";
  });

  const metaLine = [yearOf(item.release_date), cat?.name, item.publisher].filter(Boolean).join(" · ");

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        <Link
          href={`/library/${item.category}`}
          style={{ fontSize: 12.5, color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 5 }}
        >
          <span style={{ transform: "rotate(180deg)", display: "inline-flex" }}>
            <Icon name="chevronRight" size={13} />
          </span>
          {cat?.name ?? "Library"}
        </Link>
      </div>

      <div className="detail-grid">
        <div className="detail-cover">
          <div style={{ "--accent": accent } as CSSProperties}>
            <Poster item={item} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <Link href={`/items/${item.id}/edit`} className="btn btn-primary btn-sm">
              <Icon name="pencil" size={14} />
              Edit entry
            </Link>
            <FavoriteButton id={item.id} initial={item.favorite} />
            <DeleteButton id={item.id} title={item.title} category={item.category} />
          </div>
          <p style={{ fontSize: 11, color: "var(--dim)", textAlign: "center" }}>
            Added {formatDate(item.created_at)} · updated {timeAgo(item.updated_at)}
          </p>
        </div>

        <div className="detail-main">
          <div className="detail-intro">
          <div className="eyebrow" style={{ color: accent }}>
            {cat?.name ?? item.category}
            {item.favorite ? " · Favorite" : ""}
          </div>
          <h1 className="detail-title">{item.title}</h1>
          {item.subtitle ? <p className="detail-sub">{item.subtitle}</p> : null}
          <p style={{ fontSize: 13, color: "var(--dim)", marginTop: 6 }}>{metaLine}</p>

          <div className="detail-meta">
            <span className={`pill pill-${item.status}`}>{statusText(item)}</span>
            {item.owned ? <span className="badge badge-teal">Owned</span> : null}
            {typeof item.rating === "number" ? (
              <span className="badge" style={{ color: "var(--seafoam)", borderColor: "rgba(94,234,212,.3)" }}>
                <Icon name="star" size={11} fill="currentColor" />
                {item.rating.toFixed(1)} / 10
              </span>
            ) : (
              <span className="badge">Not rated</span>
            )}
            {franchise ? (
              <Link href={`/items/${franchise.id}`} className="badge badge-purple">
                <Icon name="layers" size={11} />
                {franchise.title}
              </Link>
            ) : null}
          </div>

          <div className="detail-actions">
            <QuickStatus id={item.id} status={item.status} />
            <Link href={`/items/${item.id}/edit`} className="btn btn-ghost btn-sm">
              <Icon name="sliders" size={14} />
              Change details
            </Link>
          </div>

          {progress ? (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--dim)", marginBottom: 5 }}>
                <span>Progress</span>
                <span>{progress}</span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${total && current ? Math.max(3, percent(current, total)) : 3}%`,
                  }}
                />
              </div>
            </div>
          ) : null}
          </div>

          <div className="detail-rest">
          {item.description ? (
            <section className="detail-section">
              <h2>Description</h2>
              <p className="detail-desc">{item.description}</p>
            </section>
          ) : null}

          <section className="detail-section">
            <h2>Details</h2>
            <dl className="kv">
              <dt>{cat?.releaseLabel ?? "Release"}</dt>
              <dd>{formatDate(item.release_date) || "Not set"}</dd>
              <dt>{cat?.creatorLabel ?? "Creator"}</dt>
              <dd>{item.creators.length ? item.creators.join(", ") : "Not set"}</dd>
              <dt>{cat?.publisherLabel ?? "Publisher"}</dt>
              <dd>{item.publisher || "Not set"}</dd>
              <dt>Genres</dt>
              <dd>{item.genres.length ? item.genres.join(" · ") : "Not set"}</dd>
              <dt>Ownership</dt>
              <dd>{item.owned ? "Owned" : "Not owned"}</dd>
              {item.completed_at ? (
                <>
                  <dt>Completed</dt>
                  <dd>{formatDate(item.completed_at)}</dd>
                </>
              ) : null}
              {item.franchise_id && franchise ? (
                <>
                  <dt>Universe</dt>
                  <dd>
                    <Link href={`/items/${franchise.id}`} style={{ color: "var(--purple-2)" }}>
                      {franchise.title}
                    </Link>
                  </dd>
                </>
              ) : null}
            </dl>
          </section>

          {specialFields.length ? (
            <section className="detail-section">
              <h2>{cat?.name} details</h2>
              <div className="form-grid">
                {specialFields.map((field) => (
                  <div className="stat" key={field.key} style={{ padding: "13px 15px" }}>
                    <div className="stat-label">{field.label}</div>
                    <div style={{ fontSize: 15, marginTop: 4, fontWeight: 500, wordBreak: "break-word" }}>
                      {String(item.extra[field.key])}
                      {field.suffix ? ` ${field.suffix}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {item.notes ? (
            <section className="detail-section">
              <h2>Personal notes</h2>
              <div className="note-block">{item.notes}</div>
            </section>
          ) : null}

          {item.tags.length ? (
            <section className="detail-section">
              <h2>Tags</h2>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {item.tags.map((tag) => (
                  <Link href={`/search?q=${encodeURIComponent(tag)}`} className="tag" key={tag}>
                    {tag}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {Object.keys(item.external_ids).length ? (
            <section className="detail-section">
              <h2>External identifiers</h2>
              <dl className="kv">
                {Object.entries(item.external_ids).map(([key, value]) => (
                  <div key={key} style={{ display: "contents" }}>
                    <dt>{key}</dt>
                    <dd>
                      {/^https?:\/\//.test(value) ? (
                        <a href={value} target="_blank" rel="noreferrer noopener" style={{ color: "var(--blue-2)" }}>
                          {value}
                        </a>
                      ) : (
                        value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <section className="detail-section">
            <h2>In your collections</h2>
            {collections.length ? (
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {collections.map((collection) => (
                  <Link href={`/collections/${collection.id}`} className="badge badge-purple" key={collection.id}>
                    <Icon name="layers" size={11} />
                    {collection.name}
                  </Link>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                Not in any collection yet. Add it from{" "}
                <Link href={`/items/${item.id}/edit`} style={{ color: "var(--purple-2)" }}>
                  Edit entry
                </Link>
                .
              </p>
            )}
          </section>

          {item.category === "franchises" ? (
            <section className="detail-section">
              <h2>Linked entries</h2>
              {members.length ? (
                <MiniShelf items={members} />
              ) : (
                <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                  No entries are connected to this universe yet. Edit any entry and choose this franchise.
                </p>
              )}
            </section>
          ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
