import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { uploadsDir } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { name } = await params;
  if (!/^[a-f0-9]{24}\.(jpg|jpeg|png|webp|gif|avif)$/.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const filePath = path.join(uploadsDir, name);
  if (!filePath.startsWith(uploadsDir)) return new NextResponse("Not found", { status: 404 });
  if (!fs.existsSync(filePath)) return new NextResponse("Not found", { status: 404 });

  const extension = name.split(".").pop() ?? "jpg";
  const data = fs.readFileSync(filePath);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": TYPES[extension] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=86400",
    },
  });
}
