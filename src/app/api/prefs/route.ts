import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPrefs, setPrefs } from "@/lib/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(getPrefs(user.id));
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { widgets?: unknown; dashboardTitle?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    const prefs = setPrefs(user.id, {
      widgets: Array.isArray(body.widgets) ? (body.widgets as never) : undefined,
      dashboardTitle: typeof body.dashboardTitle === "string" ? body.dashboardTitle : undefined,
    });
    return NextResponse.json(prefs);
  } catch {
    return NextResponse.json({ error: "Could not save preferences" }, { status: 400 });
  }
}
