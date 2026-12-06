"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { COLLECTION_COLORS } from "@/lib/categories";
import { Icon } from "./Icons";

export function CollectionForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("purple");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, color }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not create the collection.");
      setName("");
      setDescription("");
      setColor("purple");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the collection.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
        <Icon name="plus" size={14} />
        New collection
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="panel" style={{ padding: 16, width: "min(420px, 100%)" }}>
      {error ? <div className="auth-error">{error}</div> : null}
      <div className="field" style={{ marginBottom: 10 }}>
        <label htmlFor="collection-name">Collection name</label>
        <input
          id="collection-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Favorite horror movies"
          required
          autoFocus
        />
      </div>
      <div className="field" style={{ marginBottom: 10 }}>
        <label htmlFor="collection-description">Description</label>
        <input
          id="collection-description"
          className="input"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional"
        />
      </div>
      <div className="field" style={{ marginBottom: 14 }}>
        <label>Accent colour</label>
        <div style={{ display: "flex", gap: 8 }}>
          {COLLECTION_COLORS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setColor(option.value)}
              aria-label={option.label}
              aria-pressed={color === option.value}
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: option.hex,
                border: color === option.value ? "2px solid #fff" : "2px solid transparent",
                cursor: "pointer",
                opacity: color === option.value ? 1 : 0.7,
              }}
            />
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create collection"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
