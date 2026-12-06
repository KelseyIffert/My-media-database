export type MediaStatus = "unstarted" | "wishlist" | "in_progress" | "paused" | "completed" | "dropped";

export interface MediaItem {
  id: string;
  category: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  cover: string | null;
  release_date: string | null;
  genres: string[];
  creators: string[];
  publisher: string | null;
  rating: number | null;
  notes: string | null;
  favorite: boolean;
  owned: boolean;
  status: MediaStatus;
  tags: string[];
  external_ids: Record<string, string>;
  extra: Record<string, string | number | null>;
  franchise_id: string | null;
  progress_current: number | null;
  progress_total: number | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  count: number;
  covers: string[];
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
}

export interface FilterOptions {
  genres: string[];
  creators: string[];
  years: string[];
  tags: string[];
  franchises: { id: string; title: string }[];
  publishers: string[];
}

export interface ItemInput {
  category: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  cover?: string | null;
  release_date?: string | null;
  genres?: string[];
  creators?: string[];
  publisher?: string | null;
  rating?: number | null;
  notes?: string | null;
  favorite?: boolean;
  owned?: boolean;
  status?: MediaStatus;
  tags?: string[];
  external_ids?: Record<string, string>;
  extra?: Record<string, string | number | null>;
  franchise_id?: string | null;
  progress_current?: number | null;
  progress_total?: number | null;
}
