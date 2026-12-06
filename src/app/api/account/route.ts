import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db, nowISO } from "@/lib/db";
import {
  SESSION_COOKIE,
  findUserByEmail,
  getCurrentUser,
  verifyPassword,
} from "@/lib/auth";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { name?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  if (name !== undefined && !name) {
    return NextResponse.json({ error: "Your name cannot be empty." }, { status: 400 });
  }
  if (email !== undefined) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    const existing = findUserByEmail(email);
    if (existing && existing.id !== user.id) {
      return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
    }
  }
  db.prepare("UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email) WHERE id = ?").run(
    name ?? null,
    email ?? null,
    user.id,
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const account = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as
    | { password_hash: string }
    | undefined;
  if (!account || !verifyPassword(body.password ?? "", account.password_hash)) {
    return NextResponse.json({ error: "That password is not correct." }, { status: 403 });
  }
  db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return NextResponse.json({ ok: true, deletedAt: nowISO() });
}
