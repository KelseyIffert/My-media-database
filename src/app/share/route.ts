import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildNewItemHref, draftFromShare, type CaptureDraft } from "@/lib/draft";

export const dynamic = "force-dynamic";

function redirectToDraft(draft: CaptureDraft) {
  const href = buildNewItemHref(draft);
  return new NextResponse(null, {
    status: 303,
    headers: { Location: href },
  });
}

async function respond(draft: CaptureDraft) {
  const user = await getCurrentUser();
  if (!user) {
    const href = buildNewItemHref(draft);
    return new NextResponse(null, {
      status: 303,
      headers: { Location: `/login?next=${encodeURIComponent(href)}` },
    });
  }
  return redirectToDraft(draft);
}

function formValue(form: FormData, key: string): string | null {
  const value = form.get(key);
  return typeof value === "string" ? value : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  return respond(
    draftFromShare({
      title: url.searchParams.get("title"),
      text: url.searchParams.get("text"),
      url: url.searchParams.get("url"),
    }),
  );
}

export async function POST(request: Request) {
  let draft: CaptureDraft;
  try {
    const form = await request.formData();
    draft = draftFromShare({
      title: formValue(form, "title"),
      text: formValue(form, "text"),
      url: formValue(form, "url"),
    });
  } catch {
    draft = draftFromShare({});
  }
  return respond(draft);
}
