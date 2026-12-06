"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { COLLECTION_COLORS } from "@/lib/categories";
import { Icon } from "./Icons";

export function CollectionEditor({
  id,
  name,
  description,
  color,
}: {
  id: string;
  name: string;
  description: string | null;
  color: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftDescription, setDraftDescription] = useState(description ?? "");
  const [draftColor, setDraftColor] = useState(color);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/collections/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draftName, description: draftDescription, color: draftColor }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save.");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const response = await fetch(`/api/collections/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete the collection.");
      router.push("/collections");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the collection.");
      setBusy(false);
    }
  }

  return (
    <div className="collection-editor">
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen((v) => !v)}>
        <Icon name="pencil" size={13} />
        Edit collection
      </button>
      {open ? (
        <form onSubmit={save} className="panel" style={{ padding: 16, width: "min(380px, 100%)", textAlign: "left" }}>
          {error ? <div className="auth-error">{error}</div> : null}
          <div className="field" style={{ marginBottom: 10 }}>
            <label htmlFor="edit-name">Name</label>
            <input
              id="edit-name"
              className="input"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              required
            />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <label htmlFor="edit-description">Description</label>
            <input
              id="edit-description"
              className="input"
              value={draftDescription}
              onChange={(event) => setDraftDescription(event.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Accent colour</label>
            <div style={{ display: "flex", gap: 8 }}>
              {COLLECTION_COLORS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDraftColor(option.value)}
                  aria-label={option.label}
                  aria-pressed={draftColor === option.value}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 7,
                    background: option.hex,
                    border: draftColor === option.value ? "2px solid #fff" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
              Cancel
            </button>
            {confirming ? (
              <button type="button" className="btn btn-danger btn-sm" onClick={remove} disabled={busy}>
                Really delete?
              </button>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(true)}>
                <Icon name="trash" size={13} />
                Delete
              </button>
            )}
          </div>
          <p style={{ fontSize: 11, color: "var(--dim)", marginTop: 9 }}>
            Deleting a collection removes the shelf, never the media entries on it.
          </p>
        </form>
      ) : null}
    </div>
  );
}
