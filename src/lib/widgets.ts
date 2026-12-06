export interface WidgetDef {
  id: string;
  title: string;
  description: string;
}

export const WIDGETS: WidgetDef[] = [
  { id: "stats", title: "Collection totals", description: "Headline counters across every medium." },
  { id: "inProgress", title: "Currently enjoying", description: "Everything marked in progress." },
  { id: "recentlyAdded", title: "Recently added", description: "The newest entries in your universe." },
  { id: "recentlyCompleted", title: "Recently completed", description: "What you finished most recently." },
  { id: "upcoming", title: "Upcoming releases", description: "Entries with a release date in the future." },
  { id: "favorites", title: "Personal favorites", description: "Your starred entries, highest rated first." },
  { id: "recommended", title: "Recommended discoveries", description: "Suggestions derived from your own ratings." },
  { id: "breakdown", title: "Library breakdown", description: "How your collection splits across media types." },
];

export type WidgetPref = { id: string; visible: boolean };

export const DEFAULT_WIDGETS: WidgetPref[] = WIDGETS.map((w) => ({ id: w.id, visible: true }));

export function normalizeWidgets(raw: unknown): WidgetPref[] {
  const valid = new Set(WIDGETS.map((w) => w.id));
  if (!Array.isArray(raw)) return [...DEFAULT_WIDGETS];
  const seen = new Set<string>();
  const result: WidgetPref[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const id = String((entry as { id?: unknown }).id ?? "");
    if (!valid.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, visible: Boolean((entry as { visible?: unknown }).visible) });
  }
  for (const widget of DEFAULT_WIDGETS) {
    if (!seen.has(widget.id)) result.push({ ...widget });
  }
  return result;
}
