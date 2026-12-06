import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteAccount, SettingsData } from "@/components/SettingsData";
import { SettingsAccount } from "@/components/SettingsAccount";
import { getCurrentUser } from "@/lib/auth";
import { listBackups } from "@/lib/backup";
import { getAllItems } from "@/lib/store";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = getAllItems(user.id);
  const backups = listBackups();

  return (
    <>
      <div className="page-head">
        <div className="page-head-main">
          <div className="eyebrow">Account & data</div>
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">
            Your account, exports, backups and the tools that keep this library yours.
          </p>
        </div>
        <div className="page-actions">
          <Link href="/" className="btn btn-ghost btn-sm">
            Back to dashboard
          </Link>
        </div>
      </div>

      <SettingsAccount name={user.name} email={user.email} />

      <div className="section-head">
        <h2>Data & backups</h2>
        <span className="sub">{items.length} entries in your library</span>
      </div>
      <SettingsData backups={backups} itemCount={items.length} />

      <div className="section-head">
        <h2>About this app</h2>
        <span className="sub">Transparent by design</span>
      </div>
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Where your data lives</h2>
            </div>
          </div>
          <div className="panel-body">
            <p style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.75 }}>
              Everything is stored in a local SQLite database on the machine hosting this app, inside its{" "}
              <code>data</code> folder. Uploaded artwork lives beside it and is only served to signed-in accounts.
              Accounts are isolated: queries are scoped to the signed-in user.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Connected services</h2>
            </div>
          </div>
          <div className="panel-body">
            <p style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.75 }}>
              <span className="badge badge-red">None connected</span>
              <br />
              No external media databases, trackers or recommendation APIs are linked. Titles, ratings and
              ownership are entered manually by you. External identifier fields exist so you can record references
              yourself — they do not fetch anything.
            </p>
          </div>
        </section>
        <section className="panel danger-panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Delete account</h2>
              <p className="panel-sub">Removes the account and all of its library data.</p>
            </div>
          </div>
          <div className="panel-body">
            <DeleteAccount />
          </div>
        </section>
      </div>
    </>
  );
}
