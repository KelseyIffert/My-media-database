import fs from "node:fs";
import path from "node:path";
import { backupsDir, db, newId, nowISO } from "./db";
import {
  addToCollection,
  createCollection,
  createItem,
  getAllItems,
  getCollections,
  getPrefs,
  updateItem,
} from "./store";
import type { MediaItem } from "./types";

export interface SnapshotCollection {
  id: string;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  itemIds: string[];
}

export interface Snapshot {
  app: "my-media-universe";
  version: 1;
  exportedAt: string;
  account: { name: string; email: string };
  items: MediaItem[];
  collections: SnapshotCollection[];
  prefs: unknown;
}

export interface BackupFileInfo {
  name: string;
  size: number;
  createdAt: string;
}

export function buildSnapshot(user: { id: string; name: string; email: string }): Snapshot {
  const items = getAllItems(user.id);
  const collections = getCollections(user.id);
  const membershipRows = db
    .prepare(
      `SELECT ci.collection_id, ci.item_id FROM collection_items ci
       JOIN collections c ON c.id = ci.collection_id
       WHERE c.user_id = ?`,
    )
    .all(user.id) as { collection_id: string; item_id: string }[];
  const byCollection = new Map<string, string[]>();
  for (const row of membershipRows) {
    if (!byCollection.has(row.collection_id)) byCollection.set(row.collection_id, []);
    byCollection.get(row.collection_id)!.push(row.item_id);
  }
  return {
    app: "my-media-universe",
    version: 1,
    exportedAt: nowISO(),
    account: { name: user.name, email: user.email },
    items,
    collections: collections.map((collection) => ({
      id: collection.id,
      name: collection.name,
      description: collection.description,
      color: collection.color,
      created_at: collection.created_at,
      itemIds: byCollection.get(collection.id) ?? [],
    })),
    prefs: getPrefs(user.id),
  };
}

export function listBackups(): BackupFileInfo[] {
  try {
    return fs
      .readdirSync(backupsDir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => {
        const stat = fs.statSync(path.join(backupsDir, name));
        return { name, size: stat.size, createdAt: stat.mtime.toISOString() };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function createBackupFile(user: { id: string; name: string; email: string }): BackupFileInfo {
  const snapshot = buildSnapshot(user);
  const name = `mmu-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  const target = path.join(backupsDir, name);
  fs.writeFileSync(target, JSON.stringify(snapshot, null, 2), "utf8");
  const stat = fs.statSync(target);
  return { name, size: stat.size, createdAt: stat.mtime.toISOString() };
}

export function readBackupFile(name: string): Snapshot {
  if (!/^[A-Za-z0-9._-]+\.json$/.test(name)) throw new Error("That backup name is not valid.");
  const target = path.join(backupsDir, name);
  if (!target.startsWith(backupsDir) || !fs.existsSync(target)) {
    throw new Error("That backup no longer exists.");
  }
  const snapshot = JSON.parse(fs.readFileSync(target, "utf8")) as Snapshot;
  if (!snapshot || !Array.isArray(snapshot.items)) {
    throw new Error("That file is not a My Media Universe backup.");
  }
  return snapshot;
}

export function importSnapshot(
  userId: string,
  data: Snapshot,
  replace: boolean,
): { items: number; collections: number } {
  if (!data || !Array.isArray(data.items)) {
    throw new Error("That file is not a My Media Universe backup.");
  }
  if (replace) {
    db.prepare("DELETE FROM collection_items WHERE collection_id IN (SELECT id FROM collections WHERE user_id = ?)").run(
      userId,
    );
    db.prepare("DELETE FROM collections WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM media_items WHERE user_id = ?").run(userId);
  }

  const idMap = new Map<string, string>();
  let itemCount = 0;

  for (const raw of data.items) {
    if (!raw || typeof raw.title !== "string" || !raw.title.trim()) continue;
    const item = createItem(userId, {
      category: String(raw.category ?? "movies"),
      title: bareTitle(raw.title),
      subtitle: raw.subtitle ?? null,
      description: raw.description ?? null,
      cover: typeof raw.cover === "string" ? raw.cover : null,
      release_date: raw.release_date ?? null,
      genres: Array.isArray(raw.genres) ? raw.genres : [],
      creators: Array.isArray(raw.creators) ? raw.creators : [],
      publisher: raw.publisher ?? null,
      rating: typeof raw.rating === "number" ? raw.rating : null,
      notes: raw.notes ?? null,
      favorite: Boolean(raw.favorite),
      owned: Boolean(raw.owned),
      status: (raw.status as never) ?? "unstarted",
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      external_ids: raw.external_ids ?? {},
      extra: raw.extra ?? {},
      progress_current: raw.progress_current ?? null,
      progress_total: raw.progress_total ?? null,
    });
    idMap.set(String(raw.id), item.id);
    itemCount += 1;
    if (raw.created_at || raw.completed_at || raw.updated_at) {
      db.prepare("UPDATE media_items SET created_at = ?, completed_at = ?, updated_at = ? WHERE id = ?").run(
        raw.created_at ?? nowISO(),
        raw.completed_at ?? null,
        raw.updated_at ?? nowISO(),
        item.id,
      );
    }
  }

  for (const raw of data.items) {
    const newIdValue = idMap.get(String(raw.id));
    if (!newIdValue) continue;
    const franchise = raw.franchise_id ? idMap.get(String(raw.franchise_id)) : null;
    if (franchise) updateItem(userId, newIdValue, { franchise_id: franchise });
  }

  const collectionMap = new Map<string, string>();
  let collectionCount = 0;
  for (const raw of Array.isArray(data.collections) ? data.collections : []) {
    if (!raw || !raw.name) continue;
    const collection = createCollection(userId, {
      name: raw.name,
      description: raw.description ?? undefined,
      color: raw.color ?? "purple",
    });
    collectionMap.set(String(raw.id), collection.id);
    collectionCount += 1;
    if (raw.created_at) {
      db.prepare("UPDATE collections SET created_at = ? WHERE id = ?").run(raw.created_at, collection.id);
    }
  }

  for (const raw of Array.isArray(data.collections) ? data.collections : []) {
    const collectionId = collectionMap.get(String(raw.id));
    if (!collectionId) continue;
    for (const oldItemId of Array.isArray(raw.itemIds) ? raw.itemIds : []) {
      const newItemId = idMap.get(String(oldItemId));
      if (newItemId) addToCollection(userId, collectionId, newItemId);
    }
  }

  return { items: itemCount, collections: collectionCount };
}

function bareTitle(title: string): string {
  return title.trim().slice(0, 300);
}

export function toCsv(items: MediaItem[]): string {
  const header = [
    "id",
    "category",
    "title",
    "subtitle",
    "creators",
    "publisher",
    "release_date",
    "genres",
    "tags",
    "rating",
    "favorite",
    "owned",
    "status",
    "progress_current",
    "progress_total",
    "notes",
    "description",
    "external_ids",
    "extra",
    "completed_at",
    "created_at",
    "updated_at",
  ];
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = [header.join(",")];
  for (const item of items) {
    lines.push(
      [
        item.id,
        item.category,
        item.title,
        item.subtitle ?? "",
        item.creators.join("; "),
        item.publisher ?? "",
        item.release_date ?? "",
        item.genres.join("; "),
        item.tags.join("; "),
        item.rating ?? "",
        item.favorite ? "yes" : "no",
        item.owned ? "yes" : "no",
        item.status,
        item.progress_current ?? "",
        item.progress_total ?? "",
        item.notes ?? "",
        item.description ?? "",
        JSON.stringify(item.external_ids ?? {}),
        JSON.stringify(item.extra ?? {}),
        item.completed_at ?? "",
        item.created_at,
        item.updated_at,
      ]
        .map(escape)
        .join(","),
    );
  }
  return lines.join("\n");
}

export function uniqueBackupId(): string {
  return newId("bk_");
}
