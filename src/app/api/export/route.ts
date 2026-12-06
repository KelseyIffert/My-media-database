import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildSnapshot, toCsv } from "@/lib/backup";
import { getItems } from "@/lib/store";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "json";
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const category = url.searchParams.get("category") ?? undefined;
    const items = getItems(user.id, { category, limit: 5000 }).items;
    const csv = toCsv(items);
    return new NextResponse("\uFEFF" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="my-media-universe-${category ?? "all"}-${stamp}.csv"`,
      },
    });
  }

  const snapshot = buildSnapshot(user);
  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="my-media-universe-${stamp}.json"`,
    },
  });
}
