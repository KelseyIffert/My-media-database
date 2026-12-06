"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Icon } from "./Icons";

export function FavoriteButton({ id, initial }: { id: string; initial: boolean }) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    const next = !favorite;
    setFavorite(next);
    try {
      const response = await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favorite: next }),
      });
      if (!response.ok) throw new Error("failed");
      router.refresh();
    } catch {
      setFavorite(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn btn-sm ${favorite ? "btn-secondary" : "btn-ghost"}`}
      onClick={toggle}
      aria-pressed={favorite}
      style={favorite ? { color: "#ff9d9d", borderColor: "rgba(224,82,82,.4)" } : undefined}
    >
      <Icon name="heart" size={14} fill={favorite ? "currentColor" : "none"} />
      {favorite ? "Favorite" : "Add to favorites"}
    </button>
  );
}

export function DeleteButton({
  id,
  title,
  category,
}: {
  id: string;
  title: string;
  category: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/items/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this entry.");
      router.push(`/library/${category}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete this entry.");
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(true)}>
        <Icon name="trash" size={14} />
        Delete
      </button>
    );
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
      <span style={{ fontSize: 11.5, color: "var(--muted)" }}>Delete “{title}”?</span>
      <button type="button" className="btn btn-danger btn-sm" onClick={remove} disabled={busy}>
        {busy ? "Deleting…" : "Confirm"}
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>
        Cancel
      </button>
      {error ? <span style={{ fontSize: 11.5, color: "#f0a6a6" }}>{error}</span> : null}
    </div>
  );
}

export function QuickStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);

  async function change(next: string) {
    setValue(next);
    setBusy(true);
    try {
      await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <select
      className="select"
      value={value}
      onChange={(event) => change(event.target.value)}
      disabled={busy}
      aria-label="Change status"
    >
      <option value="unstarted">Not started</option>
      <option value="wishlist">Wishlist</option>
      <option value="in_progress">In progress</option>
      <option value="paused">Paused</option>
      <option value="completed">Completed</option>
      <option value="dropped">Dropped</option>
    </select>
  );
}

export function CollectionAddButton({ collectionId }: { collectionId: string }) {
  return (
    <Link href={`/collections/${collectionId}`} className="btn btn-secondary btn-sm">
      <Icon name="layers" size={14} />
      Open collection
    </Link>
  );
}
