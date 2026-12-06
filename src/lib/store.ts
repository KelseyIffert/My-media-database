import { db, newId, nowISO } from "./db";
import { getCategory, CATEGORIES, LIBRARY_CATEGORIES, type MediaStatus } from "./categories";
import { normalizeWidgets, DEFAULT_WIDGETS, type WidgetPref } from "./widgets";
import type { Collection, FilterOptions, ItemInput, MediaItem } from "./types";

export type { FilterOptions };

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

function asArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      return value
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function asObject(value: unknown): Record<string, string> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== null && v !== undefined) out[k] = String(v);
    }
    return out;
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return Object.fromEntries(
          Object.entries(parsed).map(([k, v]) => [k, v === null ? "" : String(v)]),
        );
      }
    } catch {
      /* ignore */
    }
  }
  return {};
}

function asExtra(value: unknown): Record<string, string | number | null> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, string | number | null>;
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, string | number | null>;
      }
    } catch {
      /* ignore */
    }
  }
  return {};
}

function normalizeStatus(value: unknown): MediaStatus {
  const allowed: MediaStatus[] = ["unstarted", "wishlist", "in_progress", "paused", "completed", "dropped"];
  return allowed.includes(value as MediaStatus) ? (value as MediaStatus) : "unstarted";
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function parseItem(row: Record<string, unknown>): MediaItem {
  return {
    id: String(row.id),
    category: String(row.category),
    title: String(row.title),
    subtitle: row.subtitle ? String(row.subtitle) : null,
    description: row.description ? String(row.description) : null,
    cover: row.cover ? String(row.cover) : null,
    release_date: row.release_date ? String(row.release_date) : null,
    genres: asArray(row.genres),
    creators: asArray(row.creators),
    publisher: row.publisher ? String(row.publisher) : null,
    rating: numOrNull(row.rating),
    notes: row.notes ? String(row.notes) : null,
    favorite: Number(row.favorite) === 1,
    owned: Number(row.owned) === 1,
    status: normalizeStatus(row.status),
    tags: asArray(row.tags),
    external_ids: asObject(row.external_ids),
    extra: asExtra(row.extra),
    franchise_id: row.franchise_id ? String(row.franchise_id) : null,
    progress_current: numOrNull(row.progress_current),
    progress_total: numOrNull(row.progress_total),
    completed_at: row.completed_at ? String(row.completed_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

export interface ItemFilters {
  q?: string;
  category?: string;
  genre?: string;
  creator?: string;
  yearFrom?: number;
  yearTo?: number;
  franchise?: string;
  minRating?: number;
  owned?: boolean;
  status?: string;
  favorite?: boolean;
  collectionId?: string;
  sort?: string;
  limit?: number;
  offset?: number;
}

const SORTS: Record<string, string> = {
  added: "created_at DESC",
  updated: "updated_at DESC",
  title: "title COLLATE NOCASE ASC",
  rating: "rating IS NULL ASC, rating DESC, title COLLATE NOCASE ASC",
  release: "release_date IS NULL ASC, release_date DESC, title COLLATE NOCASE ASC",
  oldest: "release_date IS NULL ASC, release_date ASC",
};

function buildWhere(userId: string, f: ItemFilters) {
  const where = ["user_id = ?"];
  const params: (string | number)[] = [userId];
  if (f.category) {
    where.push("category = ?");
    params.push(f.category);
  }
  if (f.q && f.q.trim()) {
    const like = `%${f.q.trim()}%`;
    where.push(
      "(title LIKE ? OR subtitle LIKE ? OR description LIKE ? OR notes LIKE ? OR creators LIKE ? OR publisher LIKE ? OR tags LIKE ? OR genres LIKE ?)",
    );
    params.push(like, like, like, like, like, like, like, like);
  }
  if (f.genre) {
    where.push("genres LIKE ?");
    params.push(`%"${f.genre}"%`);
  }
  if (f.creator) {
    where.push("creators LIKE ?");
    params.push(`%${f.creator}%`);
  }
  if (f.franchise) {
    where.push("franchise_id = ?");
    params.push(f.franchise);
  }
  if (f.yearFrom) {
    where.push("CAST(substr(release_date, 1, 4) AS INTEGER) >= ?");
    params.push(f.yearFrom);
  }
  if (f.yearTo) {
    where.push("CAST(substr(release_date, 1, 4) AS INTEGER) <= ?");
    params.push(f.yearTo);
  }
  if (typeof f.minRating === "number" && f.minRating > 0) {
    where.push("rating >= ?");
    params.push(f.minRating);
  }
  if (f.owned) where.push("owned = 1");
  if (f.status) {
    if (f.status === "active") {
      where.push("status IN ('unstarted','wishlist','in_progress','paused')");
    } else {
      where.push("status = ?");
      params.push(f.status);
    }
  }
  if (f.favorite) where.push("favorite = 1");
  if (f.collectionId) {
    where.push("id IN (SELECT item_id FROM collection_items WHERE collection_id = ?)");
    params.push(f.collectionId);
  }
  return { clause: where.join(" AND "), params };
}

export function getItems(userId: string, filters: ItemFilters = {}): { items: MediaItem[]; total: number } {
  const { clause, params } = buildWhere(userId, filters);
  const order = SORTS[filters.sort ?? "added"] ?? SORTS.added;
  const limit = Math.min(filters.limit ?? 200, 5000);
  const offset = filters.offset ?? 0;
  const rows = db
    .prepare(`SELECT * FROM media_items WHERE ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as Record<string, unknown>[];
  const countRow = db
    .prepare(`SELECT COUNT(*) AS n FROM media_items WHERE ${clause}`)
    .get(...params) as { n: number };
  return { items: rows.map(parseItem), total: countRow.n };
}

export function getAllItems(userId: string): MediaItem[] {
  return getItems(userId, { limit: 5000 }).items;
}

export function getItem(userId: string, id: string): MediaItem | null {
  const row = db
    .prepare("SELECT * FROM media_items WHERE id = ? AND user_id = ?")
    .get(id, userId) as Record<string, unknown> | undefined;
  return row ? parseItem(row) : null;
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export function createItem(userId: string, input: ItemInput): MediaItem {
  const title = (input.title ?? "").trim();
  if (!title) throw new Error("Title is required");
  const category = getCategory(input.category) ? input.category : "movies";
  const id = newId("it_");
  const ts = nowISO();
  const status = normalizeStatus(input.status);
  db.prepare(
    `INSERT INTO media_items
      (id, user_id, category, title, subtitle, description, cover, release_date, genres, creators,
       publisher, rating, notes, favorite, owned, status, tags, external_ids, extra, franchise_id,
       progress_current, progress_total, completed_at, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    id,
    userId,
    category,
    title,
    input.subtitle?.trim() || null,
    input.description?.trim() || null,
    input.cover || null,
    input.release_date?.trim() || null,
    JSON.stringify(asArray(input.genres)),
    JSON.stringify(asArray(input.creators)),
    input.publisher?.trim() || null,
    numOrNull(input.rating),
    input.notes?.trim() || null,
    input.favorite ? 1 : 0,
    input.owned ? 1 : 0,
    status,
    JSON.stringify(asArray(input.tags)),
    JSON.stringify(asObject(input.external_ids)),
    JSON.stringify(asExtra(input.extra)),
    input.franchise_id || null,
    numOrNull(input.progress_current),
    numOrNull(input.progress_total),
    status === "completed" ? ts : null,
    ts,
    ts,
  );
  return getItem(userId, id)!;
}

export function updateItem(userId: string, id: string, patch: Partial<ItemInput>): MediaItem | null {
  const existing = getItem(userId, id);
  if (!existing) return null;
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  const push = (column: string, value: string | number | null) => {
    sets.push(`${column} = ?`);
    params.push(value);
  };

  if (patch.title !== undefined) {
    const title = String(patch.title).trim();
    if (!title) throw new Error("Title cannot be empty");
    push("title", title);
  }
  if (patch.category !== undefined && getCategory(patch.category)) push("category", patch.category);
  if (patch.subtitle !== undefined) push("subtitle", patch.subtitle?.trim() || null);
  if (patch.description !== undefined) push("description", patch.description?.trim() || null);
  if (patch.cover !== undefined) push("cover", patch.cover || null);
  if (patch.release_date !== undefined) push("release_date", patch.release_date?.trim() || null);
  if (patch.genres !== undefined) push("genres", JSON.stringify(asArray(patch.genres)));
  if (patch.creators !== undefined) push("creators", JSON.stringify(asArray(patch.creators)));
  if (patch.publisher !== undefined) push("publisher", patch.publisher?.trim() || null);
  if (patch.rating !== undefined) push("rating", numOrNull(patch.rating));
  if (patch.notes !== undefined) push("notes", patch.notes?.trim() || null);
  if (patch.favorite !== undefined) push("favorite", patch.favorite ? 1 : 0);
  if (patch.owned !== undefined) push("owned", patch.owned ? 1 : 0);
  if (patch.status !== undefined) {
    const status = normalizeStatus(patch.status);
    push("status", status);
    if (status === "completed") {
      if (!existing.completed_at) push("completed_at", nowISO());
    } else {
      push("completed_at", null);
    }
  }
  if (patch.tags !== undefined) push("tags", JSON.stringify(asArray(patch.tags)));
  if (patch.external_ids !== undefined) push("external_ids", JSON.stringify(asObject(patch.external_ids)));
  if (patch.extra !== undefined) push("extra", JSON.stringify(asExtra(patch.extra)));
  if (patch.franchise_id !== undefined) push("franchise_id", patch.franchise_id || null);
  if (patch.progress_current !== undefined) push("progress_current", numOrNull(patch.progress_current));
  if (patch.progress_total !== undefined) push("progress_total", numOrNull(patch.progress_total));

  push("updated_at", nowISO());
  db.prepare(`UPDATE media_items SET ${sets.join(", ")} WHERE id = ? AND user_id = ?`).run(...params, id, userId);
  return getItem(userId, id);
}

export function deleteItem(userId: string, id: string): boolean {
  const result = db.prepare("DELETE FROM media_items WHERE id = ? AND user_id = ?").run(id, userId);
  return Number(result.changes) > 0;
}

/* ------------------------------------------------------------------ */
/* Filter options                                                      */
/* ------------------------------------------------------------------ */

export function getFilterOptions(userId: string, category?: string): FilterOptions {
  const rows = db
    .prepare("SELECT title, genres, creators, release_date, tags, publisher, id, category FROM media_items WHERE user_id = ?")
    .all(userId) as Record<string, unknown>[];
  const genres = new Set<string>();
  const creators = new Set<string>();
  const years = new Set<string>();
  const tags = new Set<string>();
  const publishers = new Set<string>();
  const franchises: { id: string; title: string }[] = [];
  for (const row of rows) {
    if (category && String(row.category) !== category) continue;
    asArray(row.genres).forEach((g) => genres.add(g));
    asArray(row.creators).forEach((c) => creators.add(c));
    asArray(row.tags).forEach((t) => tags.add(t));
    const year = String(row.release_date ?? "").slice(0, 4);
    if (/^\d{4}$/.test(year)) years.add(year);
    if (row.publisher) publishers.add(String(row.publisher));
    if (String(row.category) === "franchises") {
      franchises.push({ id: String(row.id), title: String(row.title) });
    }
  }
  return {
    genres: [...genres].sort(),
    creators: [...creators].sort(),
    years: [...years].sort((a, b) => Number(b) - Number(a)),
    tags: [...tags].sort(),
    publishers: [...publishers].sort(),
    franchises: franchises.sort((a, b) => a.title.localeCompare(b.title)),
  };
}

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export function getCollections(userId: string): Collection[] {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.description, c.color, c.created_at, ci.item_id, i.cover
       FROM collections c
       LEFT JOIN collection_items ci ON ci.collection_id = c.id
       LEFT JOIN media_items i ON i.id = ci.item_id
       WHERE c.user_id = ?
       ORDER BY c.created_at ASC`,
    )
    .all(userId) as Record<string, unknown>[];
  const map = new Map<string, Collection>();
  for (const row of rows) {
    const id = String(row.id);
    if (!map.has(id)) {
      map.set(id, {
        id,
        name: String(row.name),
        description: row.description ? String(row.description) : null,
        color: String(row.color),
        created_at: String(row.created_at),
        count: 0,
        covers: [],
      });
    }
    const collection = map.get(id)!;
    if (row.item_id) {
      collection.count += 1;
      if (row.cover && collection.covers.length < 4) collection.covers.push(String(row.cover));
    }
  }
  return [...map.values()];
}

export function getCollection(userId: string, id: string): Collection | null {
  return getCollections(userId).find((c) => c.id === id) ?? null;
}

export function createCollection(
  userId: string,
  input: { name: string; description?: string; color?: string },
): Collection {
  const name = input.name.trim();
  if (!name) throw new Error("Collection name is required");
  const id = newId("cl_");
  db.prepare(
    "INSERT INTO collections (id, user_id, name, description, color, created_at) VALUES (?,?,?,?,?,?)",
  ).run(id, userId, name, input.description?.trim() || null, input.color || "purple", nowISO());
  return getCollection(userId, id)!;
}

export function updateCollection(
  userId: string,
  id: string,
  patch: { name?: string; description?: string | null; color?: string },
): Collection | null {
  const existing = getCollection(userId, id);
  if (!existing) return null;
  const sets: string[] = [];
  const params: string[] = [];
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) throw new Error("Collection name is required");
    sets.push("name = ?");
    params.push(name);
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    params.push(patch.description?.trim() || "");
  }
  if (patch.color !== undefined) {
    sets.push("color = ?");
    params.push(patch.color);
  }
  if (sets.length) {
    db.prepare(`UPDATE collections SET ${sets.join(", ")} WHERE id = ? AND user_id = ?`).run(...params, id, userId);
  }
  return getCollection(userId, id);
}

export function deleteCollection(userId: string, id: string): void {
  db.prepare("DELETE FROM collections WHERE id = ? AND user_id = ?").run(id, userId);
}

export function addToCollection(userId: string, collectionId: string, itemId: string): boolean {
  const collection = getCollection(userId, collectionId);
  const item = getItem(userId, itemId);
  if (!collection || !item) return false;
  db.prepare(
    "INSERT OR IGNORE INTO collection_items (collection_id, item_id, added_at) VALUES (?,?,?)",
  ).run(collectionId, itemId, nowISO());
  return true;
}

export function removeFromCollection(userId: string, collectionId: string, itemId: string): void {
  const collection = getCollection(userId, collectionId);
  if (!collection) return;
  db.prepare("DELETE FROM collection_items WHERE collection_id = ? AND item_id = ?").run(collectionId, itemId);
}

export function setItemCollections(userId: string, itemId: string, collectionIds: string[]): void {
  if (!getItem(userId, itemId)) return;
  const owned = new Set(getCollections(userId).map((c) => c.id));
  db.prepare("DELETE FROM collection_items WHERE item_id = ?").run(itemId);
  for (const collectionId of collectionIds) {
    if (!owned.has(collectionId)) continue;
    db.prepare("INSERT OR IGNORE INTO collection_items (collection_id, item_id, added_at) VALUES (?,?,?)").run(
      collectionId,
      itemId,
      nowISO(),
    );
  }
}

export function itemCollectionIds(userId: string, itemId: string): string[] {
  const rows = db
    .prepare(
      `SELECT ci.collection_id FROM collection_items ci
       JOIN collections c ON c.id = ci.collection_id
       WHERE c.user_id = ? AND ci.item_id = ?`,
    )
    .all(userId, itemId) as { collection_id: string }[];
  return rows.map((r) => r.collection_id);
}

/* ------------------------------------------------------------------ */
/* Franchises                                                          */
/* ------------------------------------------------------------------ */

export function getFranchiseMembers(userId: string, franchiseId: string): MediaItem[] {
  return getItems(userId, { franchise: franchiseId, limit: 500 }).items;
}

/* ------------------------------------------------------------------ */
/* Preferences                                                         */
/* ------------------------------------------------------------------ */

export interface Prefs {
  widgets: WidgetPref[];
  dashboardTitle: string;
}

export function getPrefs(userId: string): Prefs {
  const row = db.prepare("SELECT json FROM prefs WHERE user_id = ?").get(userId) as { json: string } | undefined;
  let raw: Record<string, unknown> = {};
  if (row?.json) {
    try {
      raw = JSON.parse(row.json);
    } catch {
      raw = {};
    }
  }
  return {
    widgets: raw.widgets ? normalizeWidgets(raw.widgets) : [...DEFAULT_WIDGETS],
    dashboardTitle: typeof raw.dashboardTitle === "string" ? raw.dashboardTitle : "My Media Universe",
  };
}

export function setPrefs(userId: string, patch: Partial<Prefs>): Prefs {
  const current = getPrefs(userId);
  const next: Prefs = {
    widgets: patch.widgets ? normalizeWidgets(patch.widgets) : current.widgets,
    dashboardTitle: patch.dashboardTitle ?? current.dashboardTitle,
  };
  db.prepare(
    `INSERT INTO prefs (user_id, json) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET json = excluded.json`,
  ).run(userId, JSON.stringify(next));
  return next;
}

/* ------------------------------------------------------------------ */
/* Aggregates                                                          */
/* ------------------------------------------------------------------ */

export interface CategoryStat {
  slug: string;
  name: string;
  accent: string;
  total: number;
  completed: number;
  owned: number;
  inProgress: number;
  wishlist: number;
  favorites: number;
}

export interface Overview {
  total: number;
  totalOwned: number;
  totalCompleted: number;
  totalInProgress: number;
  totalWishlist: number;
  totalFavorites: number;
  byCategory: CategoryStat[];
  gamesOwned: number;
  moviesWatched: number;
  seriesWatched: number;
  animeWatched: number;
  booksOwned: number;
  booksRead: number;
  averageRating: number | null;
  ratedCount: number;
}

export function getOverview(items: MediaItem[]): Overview {
  const byCategory: CategoryStat[] = CATEGORIES.map((c) => {
    const list = items.filter((i) => i.category === c.slug);
    return {
      slug: c.slug,
      name: c.name,
      accent: c.accent,
      total: list.length,
      completed: list.filter((i) => i.status === "completed").length,
      owned: list.filter((i) => i.owned).length,
      inProgress: list.filter((i) => i.status === "in_progress").length,
      wishlist: list.filter((i) => i.status === "wishlist").length,
      favorites: list.filter((i) => i.favorite).length,
    };
  });
  const stat = (slug: string) => byCategory.find((c) => c.slug === slug);
  const ratings = items.map((i) => i.rating).filter((r): r is number => typeof r === "number");
  return {
    total: items.length,
    totalOwned: items.filter((i) => i.owned).length,
    totalCompleted: items.filter((i) => i.status === "completed").length,
    totalInProgress: items.filter((i) => i.status === "in_progress").length,
    totalWishlist: items.filter((i) => i.status === "wishlist").length,
    totalFavorites: items.filter((i) => i.favorite).length,
    byCategory,
    gamesOwned: stat("games")?.owned ?? 0,
    moviesWatched: stat("movies")?.completed ?? 0,
    seriesWatched: stat("tv")?.completed ?? 0,
    animeWatched: stat("anime")?.completed ?? 0,
    booksOwned: stat("books")?.owned ?? 0,
    booksRead: stat("books")?.completed ?? 0,
    averageRating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    ratedCount: ratings.length,
  };
}

export interface GenreStat {
  name: string;
  count: number;
  averageRating: number | null;
  completed: number;
}

export interface CreatorStat {
  name: string;
  count: number;
  averageRating: number | null;
}

export function getTopGenres(items: MediaItem[], limit = 12): GenreStat[] {
  const map = new Map<string, { count: number; sum: number; rated: number; completed: number }>();
  for (const item of items) {
    for (const genre of item.genres) {
      const entry = map.get(genre) ?? { count: 0, sum: 0, rated: 0, completed: 0 };
      entry.count += 1;
      if (typeof item.rating === "number") {
        entry.sum += item.rating;
        entry.rated += 1;
      }
      if (item.status === "completed") entry.completed += 1;
      map.set(genre, entry);
    }
  }
  return [...map.entries()]
    .map(([name, v]) => ({
      name,
      count: v.count,
      averageRating: v.rated ? Math.round((v.sum / v.rated) * 10) / 10 : null,
      completed: v.completed,
    }))
    .sort((a, b) => b.count - a.count || (b.averageRating ?? 0) - (a.averageRating ?? 0))
    .slice(0, limit);
}

export function getTopCreators(items: MediaItem[], limit = 10): CreatorStat[] {
  const map = new Map<string, { count: number; sum: number; rated: number }>();
  for (const item of items) {
    for (const creator of item.creators) {
      const entry = map.get(creator) ?? { count: 0, sum: 0, rated: 0 };
      entry.count += 1;
      if (typeof item.rating === "number") {
        entry.sum += item.rating;
        entry.rated += 1;
      }
      map.set(creator, entry);
    }
  }
  return [...map.entries()]
    .map(([name, v]) => ({
      name,
      count: v.count,
      averageRating: v.rated ? Math.round((v.sum / v.rated) * 10) / 10 : null,
    }))
    .sort((a, b) => b.count - a.count || (b.averageRating ?? 0) - (a.averageRating ?? 0))
    .slice(0, limit);
}

export function getRatingHistogram(items: MediaItem[]): { score: number; count: number }[] {
  return Array.from({ length: 10 }, (_, index) => {
    const score = index + 1;
    return { score, count: items.filter((i) => typeof i.rating === "number" && Math.round(i.rating) === score).length };
  });
}

export function getYearHistogram(items: MediaItem[]): { year: string; count: number }[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const year = String(item.release_date ?? "").slice(0, 4);
    if (/^\d{4}$/.test(year)) map.set(year, (map.get(year) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year.localeCompare(b.year));
}

export function getConsumptionTotals(items: MediaItem[]) {
  let hoursPlayed = 0;
  let pagesRead = 0;
  let episodesWatched = 0;
  let runtimeMinutes = 0;
  let collectibleValue = 0;
  for (const item of items) {
    const extra = item.extra ?? {};
    if (item.category === "games") hoursPlayed += Number(extra.playtimeHours ?? 0) || 0;
    if (item.category === "books" && item.status === "completed") pagesRead += Number(extra.pages ?? 0) || 0;
    if (item.category === "manga" && item.status === "completed") pagesRead += 0;
    if (item.category === "tv" || item.category === "anime") {
      episodesWatched += Number(item.progress_current ?? extra.currentEpisode ?? 0) || 0;
    }
    if (item.category === "movies" || item.category === "documentaries") {
      runtimeMinutes += Number(extra.runtime ?? 0) || 0;
    }
    if (item.category === "collectibles") collectibleValue += Number(extra.value ?? 0) || 0;
  }
  return {
    hoursPlayed: Math.round(hoursPlayed),
    pagesRead,
    episodesWatched,
    runtimeMinutes,
    collectibleValue: Math.round(collectibleValue),
  };
}

export interface Recommendation {
  item: MediaItem;
  score: number;
  reasons: string[];
}

export function getRecommendations(items: MediaItem[], limit = 12): Recommendation[] {
  const seeds = items.filter(
    (i) => (i.favorite || (i.rating ?? 0) >= 8) && i.status !== "wishlist",
  );
  if (!seeds.length) return [];
  const candidates = items.filter(
    (i) => i.status === "wishlist" || i.status === "unstarted" || i.status === "paused",
  );
  const results: Recommendation[] = [];
  for (const candidate of candidates) {
    let score = 0;
    const reasons = new Set<string>();
    for (const seed of seeds) {
      if (seed.id === candidate.id) continue;
      if (seed.franchise_id && seed.franchise_id === candidate.franchise_id) {
        score += 5;
        reasons.add("Same universe as a favorite");
      }
      const sharedCreators = seed.creators.filter((c) => candidate.creators.includes(c));
      if (sharedCreators.length) {
        score += 3 * sharedCreators.length;
        reasons.add(`Shares creator: ${sharedCreators.slice(0, 2).join(", ")}`);
      }
      const sharedGenres = seed.genres.filter((g) => candidate.genres.includes(g));
      if (sharedGenres.length) {
        score += Math.min(sharedGenres.length, 3) * 2;
        reasons.add(`Matched on ${sharedGenres.slice(0, 3).join(", ")}`);
      }
      if (seed.category === candidate.category) score += 1;
    }
    if (score > 0) {
      results.push({ item: candidate, score, reasons: [...reasons].slice(0, 3) });
    }
  }
  return results.sort((a, b) => b.score - a.score || (b.item.rating ?? 0) - (a.item.rating ?? 0)).slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

export function getReleaseTimeline(items: MediaItem[]) {
  const today = new Date().toISOString().slice(0, 10);
  const dated = items.filter((i) => i.release_date && /^\d{4}-?\d{0,2}/.test(i.release_date));
  const upcoming = dated
    .filter((i) => (i.release_date ?? "") >= today)
    .sort((a, b) => (a.release_date ?? "").localeCompare(b.release_date ?? ""));
  const recent = dated
    .filter((i) => (i.release_date ?? "") < today)
    .sort((a, b) => (b.release_date ?? "").localeCompare(a.release_date ?? ""));
  const months = new Map<string, MediaItem[]>();
  for (const item of [...upcoming, ...recent]) {
    const key = (item.release_date ?? "").slice(0, 7);
    const label = key
      ? new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })
      : "Unscheduled";
    if (!months.has(label)) months.set(label, []);
    months.get(label)!.push(item);
  }
  return {
    upcoming,
    recent,
    groups: [...months.entries()].map(([label, list]) => ({ label, items: list })),
  };
}

/* ------------------------------------------------------------------ */
/* Shelf helpers                                                       */
/* ------------------------------------------------------------------ */

export function shelfItems(items: MediaItem[], statuses: string[]): MediaItem[] {
  return items.filter((i) => statuses.includes(i.status));
}

export function categoryAccent(slug: string): string {
  return getCategory(slug)?.accent ?? "#8b5cf6";
}

export function libraryCounts(items: MediaItem[]) {
  return LIBRARY_CATEGORIES.map((c) => ({
    ...c,
    count: items.filter((i) => i.category === c.slug).length,
  }));
}
