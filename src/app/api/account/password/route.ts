import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const current = body.currentPassword ?? "";
  const next = body.newPassword ?? "";
  if (next.length < 8) {
    return NextResponse.json({ error: "The new password needs at least 8 characters." }, { status: 400 });
  }
  const account = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as
    | { password_hash: string }
    | undefined;
  if (!account || !verifyPassword(current, account.password_hash)) {
    return NextResponse.json({ error: "Your current password is not correct." }, { status: 403 });
  }
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(next), user.id);
  return NextResponse.json({ ok: true });
}
