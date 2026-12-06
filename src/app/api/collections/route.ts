import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { normalizeColor } from "@/lib/collections-api";
import { createCollection, getCollections } from "@/lib/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ collections: getCollections(user.id) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { name?: string; description?: string; color?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Give the collection a name." }, { status: 400 });
  }
  try {
    const collection = createCollection(user.id, {
      name: body.name,
      description: body.description,
      color: normalizeColor(body.color),
    });
    return NextResponse.json({ collection }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create the collection." },
      { status: 400 },
    );
  }
}
