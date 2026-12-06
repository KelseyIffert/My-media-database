import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { getCurrentUser } from "@/lib/auth";
import { getAllItems, getCollections } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const counts: Record<string, number> = {};
  for (const item of getAllItems(user.id)) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  const collections = getCollections(user.id).map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color,
  }));

  return (
    <Shell
      user={{ name: user.name, email: user.email }}
      counts={counts}
      collections={collections}
    >
      {children}
    </Shell>
  );
}
