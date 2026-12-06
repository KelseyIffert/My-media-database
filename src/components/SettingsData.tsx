"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { Icon } from "./Icons";
import type { BackupFileInfo } from "@/lib/backup";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function SettingsData({
  backups: initialBackups,
  itemCount,
}: {
  backups: BackupFileInfo[];
  itemCount: number;
}) {
  const router = useRouter();
  const [backups, setBackups] = useState(initialBackups);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [csvCategory, setCsvCategory] = useState("");
  const [confirmRestore, setConfirmRestore] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function reset() {
    setMessage(null);
    setError(null);
  }

  async function createBackup() {
    reset();
    setBusy("backup");
    try {
      const response = await fetch("/api/backup", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        backups?: BackupFileInfo[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Could not create a backup.");
      setBackups(data.backups ?? backups);
      setMessage("Backup written to the server's backups folder.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a backup.");
    } finally {
      setBusy(null);
    }
  }

  async function restore(name: string) {
    reset();
    setBusy(name);
    try {
      const response = await fetch("/api/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, replace: true }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        items?: number;
        collections?: number;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Could not restore.");
      setMessage(`Restored ${data.items ?? 0} entries and ${data.collections ?? 0} collections.`);
      setConfirmRestore(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restore.");
    } finally {
      setBusy(null);
    }
  }

  async function upload(file: File) {
    reset();
    setBusy("upload");
    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error("That file is not valid JSON.");
      }
      const response = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshot: parsed, replace: true }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        items?: number;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Could not import that file.");
      setMessage(`Imported ${data.items ?? 0} entries. Your previous library was replaced.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import that file.");
    } finally {
      setBusy(null);
    }
  }

  async function loadDemo() {
    reset();
    setBusy("demo");
    try {
      const response = await fetch("/api/demo", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        items?: number;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Could not load sample data.");
      setMessage(`Added ${data.items ?? 0} clearly-labelled sample entries.`);
      setConfirmDemo(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sample data.");
    } finally {
      setBusy(null);
    }
  }

  async function removeDemo() {
    reset();
    setBusy("removedemo");
    try {
      const response = await fetch("/api/demo", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not remove sample data.");
      setMessage("Sample entries and sample collections removed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove sample data.");
    } finally {
      setBusy(null);
    }
  }

  async function clearLibrary() {
    reset();
    setBusy("clear");
    try {
      const response = await fetch("/api/data", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not clear the library.");
      setMessage("All entries and collections were deleted. Your account remains.");
      setConfirmClear(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear the library.");
    } finally {
      setBusy(null);
    }
  }

  const csvHref = csvCategory
    ? `/api/export?format=csv&category=${csvCategory}`
    : "/api/export?format=csv";

  return (
    <>
      {message ? (
        <p style={{ fontSize: 12.5, color: "var(--seafoam)", marginBottom: 12 }}>{message}</p>
      ) : null}
      {error ? <div className="auth-error" style={{ maxWidth: 720 }}>{error}</div> : null}

      <div className="settings-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Export</h2>
              <p className="panel-sub">Take a copy of your records at any time.</p>
            </div>
          </div>
          <div className="panel-body">
            <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 12 }}>
              JSON contains every entry, collection membership and preference. CSV is one row per entry, useful for
              spreadsheets.
            </p>
            <a className="btn btn-primary btn-sm" href="/api/export?format=json" download>
              <Icon name="download" size={14} />
              Download full backup (JSON)
            </a>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
              <select
                className="select"
                value={csvCategory}
                onChange={(event) => setCsvCategory(event.target.value)}
                aria-label="CSV category"
                style={{ flex: "1 1 150px" }}
              >
                <option value="">All categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <a className="btn btn-secondary btn-sm" href={csvHref} download>
                <Icon name="download" size={14} />
                Download CSV
              </a>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Server backups</h2>
              <p className="panel-sub">Snapshots written next to the database.</p>
            </div>
            <button
              type="button"
              className="panel-link"
              onClick={createBackup}
              disabled={busy === "backup"}
              style={{ background: "none", border: "none", cursor: "pointer" }}
            >
              {busy === "backup" ? "Writing…" : "Back up now"}
            </button>
          </div>
          <div className="panel-body">
            {backups.length ? (
              <div className="mini-list">
                {backups.slice(0, 8).map((backup) => (
                  <div className="backup-row" key={backup.name}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="backup-name">{backup.name}</div>
                      <div className="backup-meta">
                        {new Date(backup.createdAt).toLocaleString()} · {formatSize(backup.size)}
                      </div>
                    </div>
                    <a
                      className="icon-btn"
                      href={`/api/backup/download?name=${encodeURIComponent(backup.name)}`}
                      title="Download"
                      aria-label={`Download ${backup.name}`}
                    >
                      <Icon name="download" size={14} />
                    </a>
                    {confirmRestore === backup.name ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => restore(backup.name)}
                          disabled={busy === backup.name}
                        >
                          {busy === backup.name ? "Restoring…" : "Replace library"}
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmRestore(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setConfirmRestore(backup.name)}
                      >
                        Restore
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                No backups yet. Backups are stored on this server only — download one to keep it somewhere else.
              </p>
            )}
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
              <p style={{ fontSize: 11.5, color: "var(--dim)", marginBottom: 8 }}>
                Restore from a JSON file you exported earlier. This replaces your current library.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current?.click()}
                disabled={busy === "upload"}
              >
                <Icon name="upload" size={14} />
                {busy === "upload" ? "Importing…" : "Import a backup file"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                  event.target.value = "";
                }}
              />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Example library</h2>
              <p className="panel-sub">Optional sample records for exploring the app.</p>
            </div>
          </div>
          <div className="panel-body">
            <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 12 }}>
              These are examples, not claims about what you own. Every sample entry is tagged{" "}
              <span className="badge">Sample data</span> and can be removed in one click. Your library is never
              populated automatically.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {confirmDemo ? (
                <>
                  <button type="button" className="btn btn-primary btn-sm" onClick={loadDemo} disabled={busy === "demo"}>
                    {busy === "demo" ? "Adding…" : "Add sample entries"}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDemo(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmDemo(true)}>
                  Load sample library
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={removeDemo} disabled={busy === "removedemo"}>
                Remove sample data
              </button>
            </div>
          </div>
        </section>

        <section className="panel danger-panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Danger zone</h2>
              <p className="panel-sub">Irreversible actions. Back up first.</p>
            </div>
          </div>
          <div className="panel-body">
            <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 12 }}>
              Your library currently holds {itemCount} {itemCount === 1 ? "entry" : "entries"}. Clearing deletes all
              entries and collections but keeps your account.
            </p>
            {confirmClear ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn btn-danger btn-sm" onClick={clearLibrary} disabled={busy === "clear"}>
                  {busy === "clear" ? "Deleting…" : `Delete all ${itemCount} entries`}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmClear(true)}>
                <Icon name="trash" size={14} />
                Clear my library
              </button>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"idle" | "confirm">("idle");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not delete the account.");
      router.push("/register");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the account.");
      setBusy(false);
    }
  }

  if (step === "idle") {
    return (
      <button type="button" className="btn btn-danger btn-sm" onClick={() => setStep("confirm")}>
        Delete my account
      </button>
    );
  }

  return (
    <form onSubmit={remove} style={{ maxWidth: 360 }}>
      {error ? <div className="auth-error">{error}</div> : null}
      <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10 }}>
        This deletes your account, every entry, collection and uploaded artwork record. Type your password to
        confirm.
      </p>
      <div className="field" style={{ marginBottom: 10 }}>
        <label htmlFor="delete-password">Password</label>
        <input
          id="delete-password"
          className="input"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit" className="btn btn-danger btn-sm" disabled={busy}>
          {busy ? "Deleting…" : "Permanently delete"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep("idle")}>
          Cancel
        </button>
      </div>
    </form>
  );
}
