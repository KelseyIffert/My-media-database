import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { safeNextPath } from "@/lib/redirects";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next);
  const user = await getCurrentUser();
  if (user) redirect(next);

  return (
    <div className="auth-wrap">
      <section className="auth-art">
        <Link href="/" className="brand" style={{ padding: 0 }}>
          <span className="brand-mark">M</span>
          <span className="brand-text">
            <span className="brand-title">My Media Universe</span>
            <span className="brand-sub">Personal archive</span>
          </span>
        </Link>
        <div className="auth-quote">
          <h2>One universe for everything you watch, read, play and collect.</h2>
          <p>
            Games, films, series, anime, books, comics, music, podcasts and the collectibles on your shelf —
            catalogued in one private library that speaks every format.
          </p>
          <div className="auth-chips">
            {CATEGORIES.map((cat) => (
              <span className="auth-chip" key={cat.slug}>
                {cat.name}
              </span>
            ))}
          </div>
        </div>
        <div style={{ position: "relative", zIndex: 1, fontSize: 12, color: "#8f98b0" }}>
          Your library stays on your own database. No imports, no invented ownership.
        </div>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-card">
          <h1>Welcome back</h1>
          <p className="sub">Sign in to continue building your collection.</p>
          <AuthForm mode="login" next={next} />
        </div>
      </section>
    </div>
  );
}
