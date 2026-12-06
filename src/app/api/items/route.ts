import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createItem, getItems, setItemCollections } from "@/lib/store";
import type { ItemInput } from "@/lib/types";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? undefined;
  const category = url.searchParams.get("category") ?? undefined;
  const exclude = url.searchParams.get("excludeCollection");
  let items = getItems(user.id, { q, category, limit: 40 }).items;
  if (exclude) {
    const { getCollections } = await import("@/lib/store");
    const collection = getCollections(user.id).find((c) => c.id === exclude);
    if (collection) {
      const membership = new Set(
        getItems(user.id, { collectionId: exclude, limit: 5000 }).items.map((i) => i.id),
      );
      items = items.filter((i) => !membership.has(i.id));
    }
  }
  return NextResponse.json({
    items: items.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      cover: item.cover,
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: (ItemInput & { collectionIds?: string[] }) | null = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!body.title || !String(body.title).trim()) {
    return NextResponse.json({ error: "A title is required." }, { status: 400 });
  }
  try {
    const item = createItem(user.id, body);
    if (Array.isArray(body.collectionIds) && body.collectionIds.length) {
      setItemCollections(user.id, item.id, body.collectionIds.map(String));
    }
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create the entry." },
      { status: 400 },
    );
  }
}
