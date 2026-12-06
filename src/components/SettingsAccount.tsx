"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SettingsAccount({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [draftName, setDraftName] = useState(name);
  const [draftEmail, setDraftEmail] = useState(email);
  const [profileState, setProfileState] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordState, setPasswordState] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProfileError(null);
    setProfileState(null);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draftName, email: draftEmail }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save.");
      setProfileState("Profile updated.");
      router.refresh();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordState(null);
    if (next !== confirm) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not change the password.");
      setPasswordState("Password changed.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Could not change the password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="settings-grid">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Profile</h2>
            <p className="panel-sub">The name and email attached to this library.</p>
          </div>
        </div>
        <div className="panel-body">
          <form onSubmit={saveProfile}>
            {profileError ? <div className="auth-error">{profileError}</div> : null}
            {profileState ? (
              <p style={{ fontSize: 12, color: "var(--seafoam)", marginBottom: 10 }}>{profileState}</p>
            ) : null}
            <div className="field" style={{ marginBottom: 12 }}>
              <label htmlFor="account-name">Name</label>
              <input
                id="account-name"
                className="input"
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                required
              />
            </div>
            <div className="field" style={{ marginBottom: 14 }}>
              <label htmlFor="account-email">Email</label>
              <input
                id="account-email"
                className="input"
                type="email"
                value={draftEmail}
                onChange={(event) => setDraftEmail(event.target.value)}
                required
              />
            </div>
            <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save profile"}
            </button>
          </form>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Password</h2>
            <p className="panel-sub">At least 8 characters. Stored only as a salted hash.</p>
          </div>
        </div>
        <div className="panel-body">
          <form onSubmit={changePassword}>
            {passwordError ? <div className="auth-error">{passwordError}</div> : null}
            {passwordState ? (
              <p style={{ fontSize: 12, color: "var(--seafoam)", marginBottom: 10 }}>{passwordState}</p>
            ) : null}
            <div className="field" style={{ marginBottom: 12 }}>
              <label htmlFor="current-password">Current password</label>
              <input
                id="current-password"
                className="input"
                type="password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            <div className="field" style={{ marginBottom: 12 }}>
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                className="input"
                type="password"
                value={next}
                onChange={(event) => setNext(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="field" style={{ marginBottom: 14 }}>
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                id="confirm-password"
                className="input"
                type="password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <button className="btn btn-secondary btn-sm" type="submit" disabled={busy}>
              Change password
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
