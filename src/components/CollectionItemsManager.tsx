"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCategory } from "@/lib/categories";
import { Icon } from "./Icons";

interface SimpleItem {
  id: string;
  title: string;
  category: string;
  cover: string | null;
}

export function CollectionItemsManager({
  collectionId,
  initialItems,
}: {
  collectionId: string;
  initialItems: SimpleItem[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SimpleItem[]>([]);
  const [items, setItems] = useState<SimpleItem[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/items?q=${encodeURIComponent(query.trim())}&excludeCollection=${collectionId}`,
        );
        const data = (await response.json().catch(() => ({ items: [] }))) as { items?: SimpleItem[] };
        setResults(data.items ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, open, collectionId]);

  async function add(item: SimpleItem) {
    setMessage(null);
    const response = await fetch(`/api/collections/${collectionId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: item.id }),
    });
    if (response.ok) {
      setItems((current) => (current.some((entry) => entry.id === item.id) ? current : [...current, item]));
      setResults((current) => current.filter((entry) => entry.id !== item.id));
      setMessage(`Added “${item.title}”.`);
      router.refresh();
    } else {
      setMessage("Could not add that entry.");
    }
  }

  async function remove(item: SimpleItem) {
    const response = await fetch(
      `/api/collections/${collectionId}/items?itemId=${encodeURIComponent(item.id)}`,
      { method: "DELETE" },
    );
    if (response.ok) {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setMessage(`Removed “${item.title}”.`);
      router.refresh();
    } else {
      setMessage("Could not remove that entry.");
    }
  }

  return (
    <section className="panel" style={{ marginTop: 22 }}>
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Manage entries</h2>
          <p className="panel-sub">Add anything from any medium, or take it off this shelf.</p>
        </div>
        <button type="button" className="panel-link" onClick={() => setOpen((v) => !v)} style={{ background: "none", border: "none", cursor: "pointer" }}>
          {open ? "Hide" : "Add entries"}
          <Icon name={open ? "arrowUp" : "chevronRight"} size={13} />
        </button>
      </div>
      <div className="panel-body">
        {open ? (
          <>
            <div className="search-form" style={{ maxWidth: 460, marginBottom: 12 }}>
              <span className="search-icon">
                <Icon name="search" size={14} />
              </span>
              <input
                className="search-input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search your library to add…"
                aria-label="Search library to add"
              />
            </div>
            {loading ? <p style={{ fontSize: 12, color: "var(--dim)" }}>Searching…</p> : null}
            {!loading && query && results.length === 0 ? (
              <p style={{ fontSize: 12, color: "var(--dim)" }}>No entries left to add for that search.</p>
            ) : null}
            {results.map((item) => (
              <div className="row-item" key={item.id}>
                <span className="thumb" style={{ width: 32, height: 42, flex: "0 0 32px" }}>
                  {item.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.cover} alt="" />
                  ) : (
                    (getCategory(item.category)?.monogram ?? "?")
                  )}
                </span>
                <span className="row-item-main">
                  <span className="row-item-title">{item.title}</span>
                  <span className="row-item-meta">{getCategory(item.category)?.name ?? item.category}</span>
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => add(item)}>
                  <Icon name="plus" size={13} />
                  Add
                </button>
              </div>
            ))}
          </>
        ) : null}

        {message ? (
          <p style={{ fontSize: 12, color: "var(--seafoam)", marginBottom: 8 }}>{message}</p>
        ) : null}

        <div style={{ marginTop: open ? 12 : 0 }}>
          {items.length ? (
            items.map((item) => (
              <div className="row-item" key={item.id}>
                <span className="thumb" style={{ width: 32, height: 42, flex: "0 0 32px" }}>
                  {item.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.cover} alt="" />
                  ) : (
                    (getCategory(item.category)?.monogram ?? "?")
                  )}
                </span>
                <span className="row-item-main">
                  <a className="row-item-title" href={`/items/${item.id}`}>
                    {item.title}
                  </a>
                  <span className="row-item-meta">{getCategory(item.category)?.name ?? item.category}</span>
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(item)}>
                  Remove
                </button>
              </div>
            ))
          ) : (
            <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
              This collection is empty. Use Add entries to place something on it.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
