import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { EmptyState, Poster, statusText } from "@/components/MediaPieces";
import { Icon } from "@/components/Icons";
import { getCurrentUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { getAllItems, getRecommendations } from "@/lib/store";

export const metadata = { title: "Recommendations" };

export default async function RecommendationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = getAllItems(user.id);
  const seeds = items.filter((item) => item.favorite || (item.rating ?? 0) >= 8);
  const candidates = items.filter((item) =>
    ["wishlist", "unstarted", "paused"].includes(item.status),
  );
  const recommendations = getRecommendations(items, 24);

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Discovery</div>
          <h1 className="page-title">Recommended Discoveries</h1>
          <p className="page-sub">
            Suggestions drawn only from your own library: your wishlist and unstarted entries, ranked by what they
            share with the things you rated highest.
          </p>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-head">
          <div>
            <h2 className="panel-title">How this works</h2>
            <p className="panel-sub">No external service, no invented titles.</p>
          </div>
        </div>
        <div className="panel-body">
          <div className="form-grid">
            <div>
              <p style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.7 }}>
                <strong style={{ color: "var(--text)" }}>{seeds.length}</strong> taste anchors — favorites or entries
                rated 8+ — are compared with{" "}
                <strong style={{ color: "var(--text)" }}>{candidates.length}</strong> candidates from your wishlist,
                paused and unstarted shelves.
              </p>
            </div>
            <div>
              <p style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.7 }}>
                Shared creators add the most weight, followed by a shared franchise, shared genres and the same
                medium. Everything stays inside your records — this page never guesses ownership or links to a
                store.
              </p>
            </div>
          </div>
        </div>
      </div>

      {recommendations.length ? (
        <div className="dash-grid">
          {recommendations.map((rec) => {
            const cat = getCategory(rec.item.category);
            return (
              <section className="panel span-6" key={rec.item.id}>
                <div className="panel-body">
                  <div style={{ display: "flex", gap: 14 }}>
                    <Link
                      href={`/items/${rec.item.id}`}
                      style={{ width: 92, flex: "0 0 92px", "--accent": cat?.accent } as CSSProperties}
                    >
                      <Poster item={rec.item} />
                    </Link>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="eyebrow" style={{ color: cat?.accent, marginBottom: 4 }}>
                        {cat?.name}
                      </div>
                      <Link href={`/items/${rec.item.id}`}>
                        <h3 style={{ fontSize: 15.5, marginBottom: 3 }}>{rec.item.title}</h3>
                      </Link>
                      <p style={{ fontSize: 11.5, color: "var(--dim)" }}>
                        {[rec.item.publisher, statusText(rec.item)].filter(Boolean).join(" · ")}
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
                        {rec.reasons.map((reason) => (
                          <span className="badge badge-purple" key={reason}>
                            {reason}
                          </span>
                        ))}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 11 }}>
                        <span className="badge badge-teal">
                          <Icon name="sparkles" size={11} />
                          Match score {rec.score}
                        </span>
                        <Link
                          href={`/items/${rec.item.id}`}
                          style={{ fontSize: 12, color: "var(--purple-2)", fontWeight: 600 }}
                        >
                          Open entry
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={seeds.length ? "No strong matches yet" : "Rate something first"}
          text={
            seeds.length
              ? "Your wishlist and unstarted entries do not yet share creators, genres or franchises with your favorites. Add a few wishlist entries and discovery will have more to work with."
              : "Recommendations are derived from entries you favorite or rate 8 or higher. Rate a few things you already love and this page fills itself."
          }
          actionHref={seeds.length ? "/wishlist" : "/search"}
          actionLabel={seeds.length ? "Open wishlist" : "Browse your library"}
          icon="sparkles"
        />
      )}
    </>
  );
}
