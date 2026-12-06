import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { addToCollection, removeFromCollection } from "@/lib/store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  let body: { itemId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!body.itemId) return NextResponse.json({ error: "Choose an entry." }, { status: 400 });
  const ok = addToCollection(user.id, id, body.itemId);
  if (!ok) return NextResponse.json({ error: "Entry or collection not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const itemId = new URL(request.url).searchParams.get("itemId");
  if (!itemId) return NextResponse.json({ error: "Missing item." }, { status: 400 });
  removeFromCollection(user.id, id, itemId);
  return NextResponse.json({ ok: true });
}
