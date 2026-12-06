export function formatDate(value?: string | null): string {
  if (!value) return "";
  const str = String(value);
  const full = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(str + "T00:00:00") : new Date(str);
  if (Number.isNaN(full.getTime())) return str;
  if (/^\d{4}$/.test(str)) return str;
  if (/^\d{4}-\d{2}$/.test(str)) {
    return full.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }
  return full.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function yearOf(value?: string | null): string {
  if (!value) return "";
  const match = String(value).match(/^(\d{4})/);
  return match ? match[1] : "";
}

export function timeAgo(value?: string | null): string {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.round(months / 12)}y ago`;
}

export function monthKey(value?: string | null): string {
  if (!value) return "Unscheduled";
  const match = String(value).match(/^(\d{4})-(\d{2})/);
  if (!match) return "Unscheduled";
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function initials(title: string): string {
  const words = title.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/);
  if (!words[0]) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + "…";
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function parseTags(value: string): string[] {
  return value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function pluralize(count: number, word: string, plural?: string): string {
  return `${count} ${count === 1 ? word : plural ?? word + "s"}`;
}

export function progressLabel(item: {
  category: string;
  progress_current: number | null;
  progress_total: number | null;
  extra: Record<string, string | number | null>;
}): string {
  const extra = item.extra ?? {};
  const current = item.progress_current;
  const total = item.progress_total;
  if (current !== null && total !== null && total > 0) return `${current} / ${total}`;
  if (current !== null) return String(current);
  if (item.category === "games") {
    const pct = Number(extra.percentComplete ?? 0);
    if (pct > 0) return `${pct}% complete`;
    const hours = Number(extra.playtimeHours ?? 0);
    if (hours > 0) return `${hours}h played`;
  }
  if (item.category === "books" || item.category === "manga") {
    const page = Number(extra.currentPage ?? extra.currentChapter ?? 0);
    const max = Number(extra.pages ?? extra.chapters ?? 0);
    if (page > 0) return max > 0 ? `${page} / ${max}` : `${page}`;
  }
  if (item.category === "anime" || item.category === "tv") {
    const ep = Number(extra.currentEpisode ?? 0);
    const max = Number(extra.episodes ?? 0);
    if (ep > 0) return max > 0 ? `Ep ${ep} / ${max}` : `Episode ${ep}`;
  }
  return "";
}
