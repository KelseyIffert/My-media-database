import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { normalizeColor } from "@/lib/collections-api";
import { deleteCollection, getCollection, updateCollection } from "@/lib/store";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  let body: { name?: string; description?: string; color?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    const collection = updateCollection(user.id, id, {
      name: body.name,
      description: body.description,
      color: body.color ? normalizeColor(body.color) : undefined,
    });
    if (!collection) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ collection });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update the collection." },
      { status: 400 },
    );
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!getCollection(user.id, id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  deleteCollection(user.id, id);
  return NextResponse.json({ ok: true });
}
