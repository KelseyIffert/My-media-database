export interface CaptureDraft {
  category?: string;
  title?: string;
  notes?: string;
  isbn?: string;
}

export type BarcodeKind = "isbn" | "barcode";

export interface BarcodeMatch {
  code: string;
  kind: BarcodeKind;
}

const ISBN_13 = /^97[89]\d{10}$/;
const UPC_EAN = /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/;
const ISBN_IN_TEXT = /97[89](?:[-\s]?\d){10}/g;

export function cleanBarcode(value: string): string {
  return value.replace(/[^0-9Xx]/g, "").toUpperCase();
}

/** Recognises ISBN-13 and the UPC/EAN codes printed beside most barcodes. */
export function classifyBarcode(value: string): BarcodeMatch | null {
  const code = cleanBarcode(value);
  if (ISBN_13.test(code)) return { code, kind: "isbn" };
  if (UPC_EAN.test(code)) return { code, kind: "barcode" };
  return null;
}

/** Finds an ISBN inside shared text or a product link. */
export function findIsbn(value: string): string | null {
  for (const match of value.matchAll(ISBN_IN_TEXT)) {
    const code = cleanBarcode(match[0]);
    if (ISBN_13.test(code)) return code;
  }
  return null;
}

function trimmed(value: string | null | undefined, max: number): string | undefined {
  const clean = (value ?? "").replace(/\u0000/g, "").trim();
  if (!clean) return undefined;
  return clean.slice(0, max);
}

/** Turns a Web Share Target payload into fields for the new-entry form. */
export function draftFromShare(input: {
  title?: string | null;
  text?: string | null;
  url?: string | null;
}): CaptureDraft {
  const sharedTitle = trimmed(input.title, 240);
  const sharedText = (input.text ?? "").replace(/\u0000/g, "").trim();
  const sharedUrl = trimmed(input.url, 2000);

  const lines = sharedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const linkLine = /^https?:\/\//i.test(sharedText.trim());
  const firstLine = lines.find((line) => !/^https?:\/\//i.test(line));
  const title = sharedTitle ?? trimmed(firstLine, 240);

  const remainder = lines
    .filter((line) => line !== title && !(sharedUrl && line === sharedUrl))
    .join("\n")
    .trim();
  const notes = [remainder, sharedUrl ? `Shared link: ${sharedUrl}` : ""]
    .filter(Boolean)
    .join("\n\n");

  const isbn = findIsbn([sharedTitle ?? "", sharedText, sharedUrl ?? ""].join("\n"));

  return {
    category: isbn ? "books" : undefined,
    title,
    notes: trimmed(notes, 4000),
    isbn: isbn ?? undefined,
  };
}

export function buildNewItemHref(draft: CaptureDraft): string {
  const params = new URLSearchParams();
  if (draft.category) params.set("category", draft.category);
  if (draft.title) params.set("title", draft.title);
  if (draft.notes) params.set("notes", draft.notes);
  if (draft.isbn) params.set("isbn", draft.isbn);
  const query = params.toString();
  return query ? `/items/new?${query}` : "/items/new";
}
