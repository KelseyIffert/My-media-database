import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { backupsDir } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!/^[A-Za-z0-9._-]+\.json$/.test(name)) {
    return NextResponse.json({ error: "Invalid backup name." }, { status: 400 });
  }
  const target = path.join(backupsDir, name);
  if (!target.startsWith(backupsDir) || !fs.existsSync(target)) {
    return NextResponse.json({ error: "Backup not found." }, { status: 404 });
  }
  const data = fs.readFileSync(target);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });
}
