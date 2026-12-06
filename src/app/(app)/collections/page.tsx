import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { CollectionForm } from "@/components/CollectionForm";
import { EmptyState } from "@/components/MediaPieces";
import { getCurrentUser } from "@/lib/auth";
import { COLLECTION_COLORS } from "@/lib/categories";
import { getCollections, getAllItems } from "@/lib/store";

export const metadata = { title: "My Collections" };

export default async function CollectionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const collections = getCollections(user.id);
  const items = getAllItems(user.id);

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Curated shelves</div>
          <h1 className="page-title">My Collections</h1>
          <p className="page-sub">
            Unlimited custom shelves that can hold any medium at once — childhood favorites, a comfort-watch
            rotation, everything in one universe.
          </p>
        </div>
        <div className="page-actions">
          <CollectionForm />
        </div>
      </div>

      {collections.length ? (
        <div className="collection-grid">
          {collections.map((collection) => {
            const hex = COLLECTION_COLORS.find((c) => c.value === collection.color)?.hex ?? "#8b5cf6";
            return (
              <Link
                href={`/collections/${collection.id}`}
                className="collection-card"
                key={collection.id}
                style={{ "--accent": hex } as CSSProperties}
              >
                <div className="collection-strip">
                  {collection.covers.length
                    ? collection.covers.map((cover, index) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <span key={index}>
                          <img src={cover} alt="" />
                        </span>
                      ))
                    : Array.from({ length: 3 }, (_, index) => (
                        <span key={index}>{String(index + 1).padStart(2, "0")}</span>
                      ))}
                </div>
                <div>
                  <div className="collection-name">
                    <span className="collection-dot" style={{ background: hex }} />
                    {collection.name}
                  </div>
                  <div className="collection-meta">
                    {collection.count} {collection.count === 1 ? "entry" : "entries"}
                    {collection.description ? ` · ${collection.description}` : ""}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No collections yet"
          text={
            items.length
              ? "Build a shelf that crosses media: favorite games, horror nights, books you own, a whole shared universe."
              : "Add a few entries first, then group them into any shelf you can imagine."
          }
          actionHref={items.length ? "/search" : "/items/new"}
          actionLabel={items.length ? "Browse your library" : "Add your first entry"}
          icon="layers"
        />
      )}
    </>
  );
}
