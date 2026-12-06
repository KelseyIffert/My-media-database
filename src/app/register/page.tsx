import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";

export const metadata = { title: "Create account" };

export default async function RegisterPage({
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
          <h2>Start with an empty shelf. Fill it with your own truth.</h2>
          <p>
            Nothing is preloaded and nothing is guessed. Every entry you add is yours: ratings, notes,
            ownership, progress and the shelf it belongs to.
          </p>
        </div>
        <div style={{ position: "relative", zIndex: 1, fontSize: 12, color: "#8f98b0" }}>
          Accounts are isolated. Your data is never mixed with another collection.
        </div>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-card">
          <h1>Create your universe</h1>
          <p className="sub">One account, every medium you care about.</p>
          <AuthForm mode="register" next={next} />
        </div>
      </section>
    </div>
  );
}
