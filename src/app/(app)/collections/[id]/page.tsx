import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { CollectionEditor } from "@/components/CollectionEditor";
import { CollectionItemsManager } from "@/components/CollectionItemsManager";
import { Icon } from "@/components/Icons";
import { MediaCollection } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { COLLECTION_COLORS } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import { getCollection, getItems } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Collection" };
  const collection = getCollection(user.id, id);
  return { title: collection ? collection.name : "Collection" };
}

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const collection = getCollection(user.id, id);
  if (!collection) notFound();

  const items = getItems(user.id, { collectionId: id, limit: 500 }).items;
  const hex = COLLECTION_COLORS.find((c) => c.value === collection.color)?.hex ?? "#8b5cf6";

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Link
          href="/collections"
          style={{ fontSize: 12.5, color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 5 }}
        >
          <span style={{ transform: "rotate(180deg)", display: "inline-flex" }}>
            <Icon name="chevronRight" size={13} />
          </span>
          All collections
        </Link>
      </div>

      <div className="collection-hero" style={{ "--accent": hex } as CSSProperties}>
        <div className="collection-strip">
          {collection.covers.length
            ? collection.covers.map((cover, index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <span key={index}>
                  <img src={cover} alt="" />
                </span>
              ))
            : Array.from({ length: 4 }, (_, index) => <span key={index}>{String(index + 1).padStart(2, "0")}</span>)}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="eyebrow" style={{ color: hex }}>
            Collection
          </div>
          <h1>
            <span className="collection-dot" style={{ background: hex, width: 10, height: 10 }} />
            {collection.name}
          </h1>
          <p className="collection-meta" style={{ marginTop: 4 }}>
            {collection.count} {collection.count === 1 ? "entry" : "entries"} · created{" "}
            {formatDate(collection.created_at)}
          </p>
          {collection.description ? (
            <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 7 }}>{collection.description}</p>
          ) : null}
        </div>
        <CollectionEditor
          id={collection.id}
          name={collection.name}
          description={collection.description}
          color={collection.color}
        />
      </div>

      {items.length ? (
        <MediaCollection items={items} />
      ) : (
        <div className="empty">
          <div className="empty-icon">
            <Icon name="layers" size={20} />
          </div>
          <div className="empty-title">This shelf is empty</div>
          <p className="empty-text">Add entries from your library below — any medium can live together here.</p>
        </div>
      )}

      <CollectionItemsManager
        collectionId={collection.id}
        initialItems={items.map((item) => ({
          id: item.id,
          title: item.title,
          category: item.category,
          cover: item.cover,
        }))}
      />
    </>
  );
}
