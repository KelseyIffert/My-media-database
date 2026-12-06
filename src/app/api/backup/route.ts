import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createBackupFile, listBackups } from "@/lib/backup";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ backups: listBackups() });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const backup = createBackupFile(user);
    return NextResponse.json({ backup, backups: listBackups() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not write the backup." }, { status: 500 });
  }
}
