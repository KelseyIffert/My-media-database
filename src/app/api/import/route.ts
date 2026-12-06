import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { importSnapshot, type Snapshot } from "@/lib/backup";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { snapshot?: Snapshot; replace?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "That file could not be read as JSON." }, { status: 400 });
  }
  if (!body.snapshot) return NextResponse.json({ error: "No backup data found." }, { status: 400 });
  try {
    const result = importSnapshot(user.id, body.snapshot, body.replace !== false);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not import that backup." },
      { status: 400 },
    );
  }
}
