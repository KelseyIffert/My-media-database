export const COLLECTION_COLOR_VALUES = ["purple", "blue", "teal", "seafoam", "red"] as const;
export type CollectionColor = (typeof COLLECTION_COLOR_VALUES)[number];

export function normalizeColor(value: unknown): CollectionColor {
  return COLLECTION_COLOR_VALUES.includes(value as CollectionColor)
    ? (value as CollectionColor)
    : "purple";
}
