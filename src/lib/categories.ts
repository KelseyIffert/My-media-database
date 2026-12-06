export type FieldType = "text" | "number" | "date" | "select" | "textarea";

export interface ExtraField {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  placeholder?: string;
  suffix?: string;
  wide?: boolean;
}

export type MediaStatus = "unstarted" | "wishlist" | "in_progress" | "paused" | "completed" | "dropped";

export const STATUSES: { value: MediaStatus; label: string }[] = [
  { value: "unstarted", label: "Not started" },
  { value: "wishlist", label: "Wishlist" },
  { value: "in_progress", label: "In progress" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "dropped", label: "Dropped" },
];

export const STATUS_LABEL: Record<MediaStatus, string> = {
  unstarted: "Not started",
  wishlist: "Wishlist",
  in_progress: "In progress",
  paused: "Paused",
  completed: "Completed",
  dropped: "Dropped",
};

export interface CategoryDef {
  slug: string;
  name: string;
  singular: string;
  monogram: string;
  accent: string;
  accentSoft: string;
  blurb: string;
  creatorLabel: string;
  publisherLabel: string;
  releaseLabel: string;
  ownedLabel: string;
  progressLabel?: string;
  playingWord: string;
  finishedWord: string;
  fields: ExtraField[];
}

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "games",
    name: "Video Games",
    singular: "Game",
    monogram: "VG",
    accent: "#8b5cf6",
    accentSoft: "rgba(139,92,246,0.18)",
    blurb: "Every world you've played, owned or still want to start.",
    creatorLabel: "Developer",
    publisherLabel: "Publisher",
    releaseLabel: "Release date",
    ownedLabel: "Owned a copy",
    progressLabel: "Hours played",
    playingWord: "Playing",
    finishedWord: "Finished",
    fields: [
      { key: "platforms", label: "Platform(s)", type: "text", placeholder: "PC, PS5, Switch" },
      { key: "format", label: "Format", type: "select", options: ["Physical", "Digital", "Subscription", "Borrowed"] },
      { key: "percentComplete", label: "Completion", type: "number", suffix: "%" },
      { key: "playtimeHours", label: "Hours played", type: "number", suffix: "h" },
      { key: "edition", label: "Edition", type: "text", placeholder: "Deluxe, GOTY, Standard" },
      { key: "multiplayer", label: "Mode", type: "select", options: ["Single-player", "Multiplayer", "Co-op", "Both"] },
    ],
  },
  {
    slug: "movies",
    name: "Movies",
    singular: "Movie",
    monogram: "MV",
    accent: "#3b82f6",
    accentSoft: "rgba(59,130,246,0.18)",
    blurb: "Your film shelf, from first watch to the ones you keep returning to.",
    creatorLabel: "Director",
    publisherLabel: "Studio",
    releaseLabel: "Release date",
    ownedLabel: "Own a copy",
    progressLabel: "Rewatches",
    playingWord: "Watching",
    finishedWord: "Watched",
    fields: [
      { key: "runtime", label: "Runtime", type: "number", suffix: "min" },
      { key: "watchedOn", label: "Last watched", type: "date" },
      { key: "format", label: "Format", type: "select", options: ["Cinema", "Streaming", "Blu-ray", "DVD", "Digital", "TV"] },
      { key: "rewatches", label: "Rewatches", type: "number" },
      { key: "country", label: "Country", type: "text", placeholder: "Japan, France, USA" },
      { key: "language", label: "Language", type: "text", placeholder: "Original language" },
    ],
  },
  {
    slug: "tv",
    name: "Television",
    singular: "Series",
    monogram: "TV",
    accent: "#14b8a6",
    accentSoft: "rgba(20,184,166,0.18)",
    blurb: "Series in progress, finished sagas and shows waiting in the queue.",
    creatorLabel: "Creator",
    publisherLabel: "Network",
    releaseLabel: "First aired",
    ownedLabel: "Own a copy",
    progressLabel: "Episodes",
    playingWord: "Watching",
    finishedWord: "Finished",
    fields: [
      { key: "seasons", label: "Seasons", type: "number" },
      { key: "episodes", label: "Episodes", type: "number" },
      { key: "currentSeason", label: "Current season", type: "number" },
      { key: "statusAiring", label: "Show status", type: "select", options: ["Ended", "Running", "Upcoming", "Hiatus", "Cancelled"] },
      { key: "runtime", label: "Episode length", type: "number", suffix: "min" },
      { key: "watchOn", label: "Watched on", type: "text", placeholder: "Netflix, Max, Blu-ray" },
    ],
  },
  {
    slug: "anime",
    name: "Anime",
    singular: "Anime",
    monogram: "AN",
    accent: "#5eead4",
    accentSoft: "rgba(94,234,212,0.16)",
    blurb: "Seasons, films and everything waiting for its turn on the watchlist.",
    creatorLabel: "Director",
    publisherLabel: "Studio",
    releaseLabel: "Release date",
    ownedLabel: "Own a copy",
    progressLabel: "Episodes",
    playingWord: "Watching",
    finishedWord: "Finished",
    fields: [
      { key: "episodes", label: "Total episodes", type: "number" },
      { key: "currentEpisode", label: "Current episode", type: "number" },
      { key: "audio", label: "Audio", type: "select", options: ["Subtitled", "Dubbed", "Both"] },
      { key: "season", label: "Season", type: "select", options: ["Winter", "Spring", "Summer", "Fall"] },
      { key: "yearSeason", label: "Season year", type: "text", placeholder: "2024" },
      { key: "sourceMaterial", label: "Source", type: "select", options: ["Manga", "Light novel", "Visual novel", "Original", "Game"] },
    ],
  },
  {
    slug: "books",
    name: "Books",
    singular: "Book",
    monogram: "BK",
    accent: "#6366f1",
    accentSoft: "rgba(99,102,241,0.18)",
    blurb: "Owned volumes, reading list and the books that stayed with you.",
    creatorLabel: "Author",
    publisherLabel: "Publisher",
    releaseLabel: "Published",
    ownedLabel: "Own a copy",
    progressLabel: "Pages",
    playingWord: "Reading",
    finishedWord: "Read",
    fields: [
      { key: "pages", label: "Pages", type: "number" },
      { key: "currentPage", label: "Current page", type: "number" },
      { key: "isbn", label: "ISBN", type: "text", placeholder: "9780000000000" },
      { key: "format", label: "Format", type: "select", options: ["Hardcover", "Paperback", "Ebook", "Audiobook"] },
      { key: "startedOn", label: "Started", type: "date" },
      { key: "finishedOn", label: "Finished", type: "date" },
      { key: "series", label: "Series", type: "text", placeholder: "Part of a series?" },
      { key: "seriesNumber", label: "Book #", type: "number" },
    ],
  },
  {
    slug: "manga",
    name: "Manga & Comics",
    singular: "Volume",
    monogram: "MC",
    accent: "#a78bfa",
    accentSoft: "rgba(167,139,250,0.18)",
    blurb: "Volumes, chapters and the runs you follow issue by issue.",
    creatorLabel: "Writer / Artist",
    publisherLabel: "Publisher",
    releaseLabel: "Published",
    ownedLabel: "Own a copy",
    progressLabel: "Chapters",
    playingWord: "Reading",
    finishedWord: "Read",
    fields: [
      { key: "volumes", label: "Volumes", type: "number" },
      { key: "chapters", label: "Chapters", type: "number" },
      { key: "currentChapter", label: "Current chapter", type: "number" },
      { key: "format", label: "Format", type: "select", options: ["Tankobon", "Omnibus", "Digital", "Single issues"] },
      { key: "readingDirection", label: "Reading direction", type: "select", options: ["Right to left", "Left to right", "Webtoon"] },
      { key: "magazine", label: "Magazine", type: "text", placeholder: "Weekly Shonen Jump" },
    ],
  },
  {
    slug: "music",
    name: "Music",
    singular: "Album",
    monogram: "MU",
    accent: "#2dd4bf",
    accentSoft: "rgba(45,212,191,0.16)",
    blurb: "Albums, EPs and records that live in your collection.",
    creatorLabel: "Artist",
    publisherLabel: "Label",
    releaseLabel: "Released",
    ownedLabel: "Own a copy",
    progressLabel: "Tracks",
    playingWord: "Listening",
    finishedWord: "Heard",
    fields: [
      { key: "albumType", label: "Type", type: "select", options: ["Album", "EP", "Single", "Live album", "Compilation", "Soundtrack"] },
      { key: "tracks", label: "Tracks", type: "number" },
      { key: "runtime", label: "Runtime", type: "number", suffix: "min" },
      { key: "format", label: "Format", type: "select", options: ["Vinyl", "CD", "Cassette", "Digital"] },
      { key: "lastPlayed", label: "Last played", type: "date" },
      { key: "favoriteTrack", label: "Favorite track", type: "text" },
    ],
  },
  {
    slug: "podcasts",
    name: "Podcasts",
    singular: "Podcast",
    monogram: "PC",
    accent: "#60a5fa",
    accentSoft: "rgba(96,165,250,0.16)",
    blurb: "Shows you follow and episodes you plan to get to.",
    creatorLabel: "Host",
    publisherLabel: "Network",
    releaseLabel: "First episode",
    ownedLabel: "Subscribed",
    progressLabel: "Episodes heard",
    playingWord: "Listening",
    finishedWord: "Caught up",
    fields: [
      { key: "episodes", label: "Episodes", type: "number" },
      { key: "currentEpisode", label: "Episodes heard", type: "number" },
      { key: "avgLength", label: "Avg. length", type: "number", suffix: "min" },
      { key: "cadence", label: "Schedule", type: "select", options: ["Daily", "Weekly", "Biweekly", "Monthly", "Irregular", "Ended"] },
      { key: "feedUrl", label: "Feed URL", type: "text", placeholder: "https://..." },
      { key: "listenOn", label: "Listen on", type: "text", placeholder: "Spotify, Apple Podcasts" },
    ],
  },
  {
    slug: "documentaries",
    name: "Documentaries",
    singular: "Documentary",
    monogram: "DC",
    accent: "#e05252",
    accentSoft: "rgba(224,82,82,0.16)",
    blurb: "Non-fiction films, series and investigations worth your time.",
    creatorLabel: "Director",
    publisherLabel: "Studio",
    releaseLabel: "Released",
    ownedLabel: "Own a copy",
    progressLabel: "Runtime",
    playingWord: "Watching",
    finishedWord: "Watched",
    fields: [
      { key: "runtime", label: "Runtime", type: "number", suffix: "min" },
      { key: "format", label: "Format", type: "select", options: ["Film", "Series", "Limited series"] },
      { key: "watchedOn", label: "Last watched", type: "date" },
      { key: "subject", label: "Subject", type: "text", placeholder: "Nature, history, music" },
      { key: "narrator", label: "Narrator", type: "text" },
      { key: "country", label: "Country", type: "text" },
    ],
  },
  {
    slug: "franchises",
    name: "Franchises & Universes",
    singular: "Franchise",
    monogram: "FR",
    accent: "#9f7aea",
    accentSoft: "rgba(159,122,234,0.18)",
    blurb: "The big connected worlds that tie your library together.",
    creatorLabel: "Original creator",
    publisherLabel: "Owner / Studio",
    releaseLabel: "Started",
    ownedLabel: "Active",
    playingWord: "Exploring",
    finishedWord: "Completed",
    fields: [
      { key: "franchiseType", label: "Type", type: "select", options: ["Film series", "Game series", "Shared universe", "Book series", "Multimedia", "TV universe"] },
      { key: "entryCount", label: "Known entries", type: "number" },
      { key: "statusFranchise", label: "State", type: "select", options: ["Ongoing", "Concluded", "Rebooted", "Dormant"] },
      { key: "startYear", label: "Start year", type: "text" },
      { key: "canonNotes", label: "Canon notes", type: "textarea", wide: true },
      { key: "watchOrder", label: "Suggested order", type: "textarea", wide: true },
    ],
  },
  {
    slug: "collectibles",
    name: "Collectibles",
    singular: "Collectible",
    monogram: "CO",
    accent: "#c26b5a",
    accentSoft: "rgba(194,107,90,0.16)",
    blurb: "Figures, statues, cards and the physical pieces you treasure.",
    creatorLabel: "Maker / Artist",
    publisherLabel: "Manufacturer",
    releaseLabel: "Released",
    ownedLabel: "In hand",
    progressLabel: "Quantity",
    playingWord: "Hunting",
    finishedWord: "Secured",
    fields: [
      { key: "itemType", label: "Type", type: "select", options: ["Figure", "Statue", "Trading card", "Steelbook", "Poster", "Prop", "Board game", "Other"] },
      { key: "condition", label: "Condition", type: "select", options: ["Mint", "Sealed", "Excellent", "Good", "Fair", "Damaged"] },
      { key: "edition", label: "Edition", type: "text", placeholder: "Limited, numbered" },
      { key: "quantity", label: "Quantity", type: "number" },
      { key: "value", label: "Estimated value", type: "number", suffix: "$" },
      { key: "acquiredOn", label: "Acquired", type: "date" },
      { key: "storageLocation", label: "Storage location", type: "text" },
      { key: "authentic", label: "Authenticity", type: "select", options: ["Official", "Licensed", "Unofficial", "Unknown"] },
    ],
  },
];

export const FRANCHISE_SLUG = "franchises";

export function getCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export const LIBRARY_CATEGORIES = CATEGORIES.filter((c) => c.slug !== FRANCHISE_SLUG);

export function categoryName(slug: string): string {
  return getCategory(slug)?.name ?? slug;
}

export const COLLECTION_COLORS: { value: string; label: string; hex: string }[] = [
  { value: "purple", label: "Purple", hex: "#8b5cf6" },
  { value: "blue", label: "Blue", hex: "#3b82f6" },
  { value: "teal", label: "Teal", hex: "#14b8a6" },
  { value: "seafoam", label: "Seafoam", hex: "#5eead4" },
  { value: "red", label: "Deep red", hex: "#c53b3b" },
];
