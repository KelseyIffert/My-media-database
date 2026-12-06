import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { importSnapshot, readBackupFile } from "@/lib/backup";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { name?: string; replace?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!body.name) return NextResponse.json({ error: "Choose a backup." }, { status: 400 });
  try {
    const snapshot = readBackupFile(body.name);
    const result = importSnapshot(user.id, snapshot, body.replace !== false);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not restore that backup." },
      { status: 400 },
    );
  }
}
