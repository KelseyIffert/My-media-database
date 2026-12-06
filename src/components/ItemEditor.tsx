"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, FRANCHISE_SLUG, STATUSES, getCategory } from "@/lib/categories";
import type { BarcodeMatch } from "@/lib/draft";
import { BarcodeScanner } from "./BarcodeScanner";
import { Icon } from "./Icons";
import type { Collection, MediaItem } from "@/lib/types";

interface Draft {
  category: string;
  title: string;
  subtitle: string;
  description: string;
  creators: string;
  publisher: string;
  release_date: string;
  genres: string;
  tags: string;
  rating: number | null;
  status: string;
  owned: boolean;
  favorite: boolean;
  progress_current: string;
  progress_total: string;
  notes: string;
  cover: string | null;
  extra: Record<string, string>;
  external_ids: { key: string; value: string }[];
  franchise_id: string;
  collectionIds: string[];
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function makeDraft(item?: MediaItem, presetCategory?: string): Draft {
  if (!item) {
    return {
      category: presetCategory && getCategory(presetCategory) ? presetCategory : "games",
      title: "",
      subtitle: "",
      description: "",
      creators: "",
      publisher: "",
      release_date: "",
      genres: "",
      tags: "",
      rating: null,
      status: "unstarted",
      owned: false,
      favorite: false,
      progress_current: "",
      progress_total: "",
      notes: "",
      cover: null,
      extra: {},
      external_ids: [],
      franchise_id: "",
      collectionIds: [],
    };
  }
  const extra: Record<string, string> = {};
  for (const [key, value] of Object.entries(item.extra ?? {})) {
    if (value !== null && value !== undefined) extra[key] = String(value);
  }
  return {
    category: item.category,
    title: item.title,
    subtitle: item.subtitle ?? "",
    description: item.description ?? "",
    creators: item.creators.join(", "),
    publisher: item.publisher ?? "",
    release_date: item.release_date ?? "",
    genres: item.genres.join(", "),
    tags: item.tags.join(", "),
    rating: item.rating,
    status: item.status,
    owned: item.owned,
    favorite: item.favorite,
    progress_current: item.progress_current === null ? "" : String(item.progress_current),
    progress_total: item.progress_total === null ? "" : String(item.progress_total),
    notes: item.notes ?? "",
    cover: item.cover,
    extra,
    external_ids: Object.entries(item.external_ids ?? {}).map(([key, value]) => ({ key, value: String(value) })),
    franchise_id: item.franchise_id ?? "",
    collectionIds: [],
  };
}

export function ItemEditor({
  mode,
  item,
  collections,
  initialCollectionIds,
  franchiseOptions,
  presetCategory,
  initialDraft,
  autoScan = false,
}: {
  mode: "create" | "edit";
  item?: MediaItem;
  collections: Collection[];
  initialCollectionIds?: string[];
  franchiseOptions: { id: string; title: string }[];
  presetCategory?: string;
  initialDraft?: { title?: string; notes?: string; isbn?: string };
  autoScan?: boolean;
}) {
  const router = useRouter();
  const initial = makeDraft(item, presetCategory);
  if (initialCollectionIds) initial.collectionIds = initialCollectionIds;
  if (initialDraft?.title) initial.title = initialDraft.title;
  if (initialDraft?.notes) initial.notes = initialDraft.notes;
  if (initialDraft?.isbn) initial.extra = { ...initial.extra, isbn: initialDraft.isbn };

  const [draft, setDraft] = useState<Draft>(initial);
  const [saveState, setSaveState] = useState<"saved" | "pending" | "saving" | "error">("saved");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const dirty = useRef(false);
  const mounted = useRef(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const category = getCategory(draft.category);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    dirty.current = true;
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateExtra(key: string, value: string) {
    dirty.current = true;
    setDraft((current) => ({ ...current, extra: { ...current.extra, [key]: value } }));
  }

  function applyScan(result: BarcodeMatch) {
    const hasIsbnField = category?.fields.some((field) => field.key === "isbn") ?? false;
    if (result.kind === "isbn" && (hasIsbnField || mode === "create")) {
      const switched = !hasIsbnField;
      dirty.current = true;
      setDraft((current) => ({
        ...current,
        category: switched ? "books" : current.category,
        extra: { ...current.extra, isbn: result.code },
      }));
      setScanNote(
        `ISBN ${result.code} added${switched ? " — switched this entry to Books" : ""}.`,
      );
      return;
    }
    dirty.current = true;
    setDraft((current) => {
      const rows = [...current.external_ids];
      const index = rows.findIndex((row) => ["barcode", "upc", "ean"].includes(row.key.trim().toLowerCase()));
      if (index >= 0) rows[index] = { ...rows[index], value: result.code };
      else rows.push({ key: result.kind === "isbn" ? "isbn" : "barcode", value: result.code });
      return { ...current, external_ids: rows };
    });
    setScanNote(
      `${result.kind === "isbn" ? "ISBN" : "Barcode"} ${result.code} added under External identifiers.`,
    );
  }

  function buildPayload() {
    const extra: Record<string, string | number | null> = {};
    for (const field of category?.fields ?? []) {
      const raw = draft.extra[field.key];
      if (raw === undefined || raw === "") continue;
      extra[field.key] = field.type === "number" ? Number(raw) : raw;
    }
    return {
      category: draft.category,
      title: draft.title,
      subtitle: draft.subtitle,
      description: draft.description,
      creators: splitList(draft.creators),
      publisher: draft.publisher,
      release_date: draft.release_date,
      genres: splitList(draft.genres),
      tags: splitList(draft.tags),
      rating: draft.rating,
      status: draft.status,
      owned: draft.owned,
      favorite: draft.favorite,
      progress_current: draft.progress_current === "" ? null : Number(draft.progress_current),
      progress_total: draft.progress_total === "" ? null : Number(draft.progress_total),
      notes: draft.notes,
      cover: draft.cover,
      franchise_id: draft.franchise_id || null,
      extra,
      external_ids: Object.fromEntries(
        draft.external_ids.filter((row) => row.key.trim()).map((row) => [row.key.trim(), row.value]),
      ),
      collectionIds: draft.collectionIds,
    };
  }

  async function save() {
    if (mode !== "edit" || !item) return;
    if (!draft.title.trim()) {
      setError("A title is required.");
      setSaveState("error");
      return;
    }
    setSaveState("saving");
    setError(null);
    try {
      const response = await fetch(`/api/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not save.");
      }
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  useEffect(() => {
    if (mode !== "edit") return;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!dirty.current) return;
    setSaveState("pending");
    const timer = setTimeout(() => {
      void save();
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  async function create() {
    if (!draft.title.trim()) {
      setError("Give this entry a title before creating it.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = (await response.json().catch(() => ({}))) as { item?: MediaItem; error?: string };
      if (!response.ok || !data.item) {
        throw new Error(data.error || "Could not create the entry.");
      }
      router.push(`/items/${data.item.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the entry.");
      setBusy(false);
    }
  }

  async function uploadCover(file: File) {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error || "Upload failed.");
      update("cover", data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const saveLabel =
    saveState === "saving"
      ? "Saving…"
      : saveState === "pending"
        ? "Unsaved changes"
        : saveState === "error"
          ? "Not saved"
          : "All changes saved";

  return (
    <>
      <div className="editor-bar">
        <div style={{ minWidth: 0 }}>
          <div className="eyebrow" style={{ marginBottom: 2 }}>
            {mode === "create" ? "New entry" : "Editing"}
          </div>
          <h1 style={{ fontSize: 22, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {draft.title.trim() || `Untitled ${category?.singular.toLowerCase() ?? "entry"}`}
          </h1>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {mode === "edit" ? (
            <span className={`saving${saveState === "pending" || saveState === "saving" ? " pending" : ""}`}>
              <span className="dot" />
              {saveLabel}
            </span>
          ) : null}
          {mode === "edit" && item ? (
            <Link href={`/items/${item.id}`} className="btn btn-secondary btn-sm">
              Done
            </Link>
          ) : (
            <>
              <Link href={`/library/${draft.category}`} className="btn btn-ghost btn-sm">
                Cancel
              </Link>
              <button type="button" className="btn btn-primary btn-sm" onClick={create} disabled={busy}>
                {busy ? "Creating…" : "Create entry"}
              </button>
            </>
          )}
        </div>
      </div>

      {error ? <div className="auth-error" style={{ maxWidth: 620 }}>{error}</div> : null}

      <div className="panel">
        <div className="panel-body">
          <div className="form-section" style={{ marginTop: 0 }}>
            <div className="form-section-head">
              <h3>Identity</h3>
              <p>What is it, and who made it?</p>
              <div className="scan-slot">
                <BarcodeScanner onDetected={applyScan} autoOpen={autoScan && mode === "create"} />
              </div>
            </div>
            {scanNote ? (
              <p className="scan-note" role="status">
                {scanNote}
              </p>
            ) : null}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="category">Medium</label>
                <select
                  id="category"
                  className="input"
                  value={draft.category}
                  onChange={(event) => update("category", event.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="title">Title *</label>
                <input
                  id="title"
                  className="input"
                  value={draft.title}
                  onChange={(event) => update("title", event.target.value)}
                  placeholder="The exact title"
                />
              </div>
              <div className="field">
                <label htmlFor="subtitle">Subtitle</label>
                <input
                  id="subtitle"
                  className="input"
                  value={draft.subtitle}
                  onChange={(event) => update("subtitle", event.target.value)}
                  placeholder="Season, edition, volume…"
                />
              </div>
              <div className="field">
                <label htmlFor="creators">{category?.creatorLabel ?? "Creator"}</label>
                <input
                  id="creators"
                  className="input"
                  value={draft.creators}
                  onChange={(event) => update("creators", event.target.value)}
                  placeholder="Separate multiple names with commas"
                />
              </div>
              <div className="field">
                <label htmlFor="publisher">{category?.publisherLabel ?? "Publisher"}</label>
                <input
                  id="publisher"
                  className="input"
                  value={draft.publisher}
                  onChange={(event) => update("publisher", event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="release">{category?.releaseLabel ?? "Release date"}</label>
                <input
                  id="release"
                  className="input"
                  value={draft.release_date}
                  onChange={(event) => update("release_date", event.target.value)}
                  placeholder="YYYY, YYYY-MM or YYYY-MM-DD"
                />
              </div>
              <div className="field">
                <label htmlFor="genres">Genres</label>
                <input
                  id="genres"
                  className="input"
                  value={draft.genres}
                  onChange={(event) => update("genres", event.target.value)}
                  placeholder="RPG, Fantasy, Horror"
                />
              </div>
              <div className="field">
                <label htmlFor="tags">Tags</label>
                <input
                  id="tags"
                  className="input"
                  value={draft.tags}
                  onChange={(event) => update("tags", event.target.value)}
                  placeholder="Comfort pick, Co-op, Replay soon"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <h3>Your relationship with it</h3>
              <p>Status, ownership, rating and favorites.</p>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="status">Status</label>
                <select
                  id="status"
                  className="input"
                  value={draft.status}
                  onChange={(event) => update("status", event.target.value)}
                >
                  {STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Personal rating</label>
                <div className="star-input">
                  {Array.from({ length: 10 }, (_, index) => {
                    const value = index + 1;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={draft.rating !== null && value <= draft.rating ? "on" : ""}
                        onClick={() => update("rating", draft.rating === value ? null : value)}
                        aria-label={`Rate ${value} out of 10`}
                      >
                        <Icon name="star" size={15} fill="currentColor" />
                      </button>
                    );
                  })}
                  <span className="rating-number">{draft.rating ? `${draft.rating}/10` : "Not rated"}</span>
                </div>
              </div>
              <div className="field">
                <label htmlFor="progress-current">Progress now</label>
                <input
                  id="progress-current"
                  className="input"
                  type="number"
                  min={0}
                  value={draft.progress_current}
                  onChange={(event) => update("progress_current", event.target.value)}
                  placeholder={category?.progressLabel ? `Current ${category.progressLabel.toLowerCase()}` : "Current"}
                />
              </div>
              <div className="field">
                <label htmlFor="progress-total">Progress total</label>
                <input
                  id="progress-total"
                  className="input"
                  type="number"
                  min={0}
                  value={draft.progress_total}
                  onChange={(event) => update("progress_total", event.target.value)}
                  placeholder={category?.progressLabel ?? "Total"}
                />
              </div>
              <div className="field">
                <label htmlFor="franchise">Franchise / universe</label>
                <select
                  id="franchise"
                  className="input"
                  value={draft.franchise_id}
                  onChange={(event) => update("franchise_id", event.target.value)}
                >
                  <option value="">Not part of a franchise</option>
                  {franchiseOptions.map((franchise) => (
                    <option key={franchise.id} value={franchise.id}>
                      {franchise.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ justifyContent: "flex-end", gap: 10 }}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={draft.owned}
                    onChange={(event) => update("owned", event.target.checked)}
                  />
                  {category?.ownedLabel ?? "Owned"}
                </label>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={draft.favorite}
                    onChange={(event) => update("favorite", event.target.checked)}
                  />
                  Mark as personal favorite
                </label>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <h3>Artwork</h3>
              <p>Cover, poster or still — stored with your library.</p>
            </div>
            <div className="cover-field">
              <div className="cover-preview">
                {draft.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={draft.cover} alt="Cover preview" />
                ) : (
                  <Icon name="upload" size={19} />
                )}
              </div>
              <div>
                <div className="upload-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                  >
                    <Icon name="upload" size={14} />
                    {uploading ? "Uploading…" : draft.cover ? "Replace artwork" : "Upload artwork"}
                  </button>
                  {draft.cover ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => update("cover", null)}>
                      Remove
                    </button>
                  ) : null}
                </div>
                <p style={{ fontSize: 11.5, color: "var(--dim)", marginTop: 7 }}>
                  JPG, PNG, WebP, AVIF or GIF up to 8 MB. Images are only served to signed-in accounts.
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadCover(file);
                  event.target.value = "";
                }}
              />
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <h3>Description & notes</h3>
              <p>What it is, and what you thought of it.</p>
            </div>
            <div className="form-grid">
              <div className="field wide">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  className="textarea"
                  value={draft.description}
                  onChange={(event) => update("description", event.target.value)}
                  placeholder="Synopsis or a short summary in your own words."
                />
              </div>
              <div className="field wide">
                <label htmlFor="notes">Personal notes</label>
                <textarea
                  id="notes"
                  className="textarea"
                  value={draft.notes}
                  onChange={(event) => update("notes", event.target.value)}
                  placeholder="Memories, quotes, where you were when you experienced it."
                />
              </div>
            </div>
          </div>

          {category && category.fields.length ? (
            <div className="form-section">
              <div className="form-section-head">
                <h3>{category.name} details</h3>
                <p>Fields specific to this medium.</p>
              </div>
              <div className="form-grid">
                {category.fields.map((field) => (
                  <div className={`field${field.wide ? " wide" : ""}`} key={field.key}>
                    <label htmlFor={`extra-${field.key}`}>{field.label}</label>
                    {field.type === "select" ? (
                      <select
                        id={`extra-${field.key}`}
                        className="input"
                        value={draft.extra[field.key] ?? ""}
                        onChange={(event) => updateExtra(field.key, event.target.value)}
                      >
                        <option value="">Not set</option>
                        {(field.options ?? []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "textarea" ? (
                      <textarea
                        id={`extra-${field.key}`}
                        className="textarea"
                        value={draft.extra[field.key] ?? ""}
                        onChange={(event) => updateExtra(field.key, event.target.value)}
                      />
                    ) : (
                      <div style={{ position: "relative" }}>
                        <input
                          id={`extra-${field.key}`}
                          className="input"
                          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                          value={draft.extra[field.key] ?? ""}
                          onChange={(event) => updateExtra(field.key, event.target.value)}
                          placeholder={field.placeholder}
                          style={field.suffix ? { paddingRight: 38 } : undefined}
                        />
                        {field.suffix ? (
                          <span
                            style={{
                              position: "absolute",
                              right: 11,
                              top: "50%",
                              transform: "translateY(-50%)",
                              fontSize: 11.5,
                              color: "var(--dim)",
                            }}
                          >
                            {field.suffix}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="form-section">
            <div className="form-section-head">
              <h3>External identifiers</h3>
              <p>Optional references to other databases.</p>
            </div>
            {draft.external_ids.map((row, index) => (
              <div className="id-row" key={index}>
                <input
                  className="input"
                  value={row.key}
                  onChange={(event) => {
                    const next = [...draft.external_ids];
                    next[index] = { ...next[index], key: event.target.value };
                    update("external_ids", next);
                  }}
                  placeholder="Source (IMDb, IGDB, ISBN)"
                  aria-label="Identifier source"
                />
                <input
                  className="input"
                  value={row.value}
                  onChange={(event) => {
                    const next = [...draft.external_ids];
                    next[index] = { ...next[index], value: event.target.value };
                    update("external_ids", next);
                  }}
                  placeholder="Identifier value"
                  aria-label="Identifier value"
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() =>
                    update(
                      "external_ids",
                      draft.external_ids.filter((_, i) => i !== index),
                    )
                  }
                  aria-label="Remove identifier"
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => update("external_ids", [...draft.external_ids, { key: "", value: "" }])}
            >
              <Icon name="plus" size={13} />
              Add identifier
            </button>
          </div>

          <div className="form-section">
            <div className="form-section-head">
              <h3>Collections</h3>
              <p>Place this entry on any of your shelves.</p>
            </div>
            {collections.length ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 18px" }}>
                {collections.map((collection) => (
                  <label className="checkbox-row" key={collection.id}>
                    <input
                      type="checkbox"
                      checked={draft.collectionIds.includes(collection.id)}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...draft.collectionIds, collection.id]
                          : draft.collectionIds.filter((id) => id !== collection.id);
                        update("collectionIds", next);
                      }}
                    />
                    {collection.name}
                  </label>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: "var(--dim)" }}>
                You have no collections yet.{" "}
                <Link href="/collections" style={{ color: "var(--purple-2)" }}>
                  Create your first collection
                </Link>{" "}
                — collections can mix every medium.
              </p>
            )}
          </div>

          {mode === "create" ? (
            <div className="form-foot">
              <button type="button" className="btn btn-primary" onClick={create} disabled={busy}>
                {busy ? "Creating…" : "Create entry"}
              </button>
              <Link href={`/library/${draft.category}`} className="btn btn-ghost">
                Cancel
              </Link>
            </div>
          ) : (
            <div className="form-foot">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  dirty.current = true;
                  void save();
                }}
              >
                Save now
              </button>
              <Link href={`/items/${item?.id}`} className="btn btn-ghost">
                Back to entry
              </Link>
              <span className="saving" style={{ marginLeft: "auto", alignSelf: "center" }}>
                {saveLabel}
              </span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
