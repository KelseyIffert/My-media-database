import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { removeDemo, seedDemo } from "@/lib/demo";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = seedDemo(user.id);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create the sample library." }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  removeDemo(user.id);
  return NextResponse.json({ ok: true });
}
