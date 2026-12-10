import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import CollectionListClient from "@/components/collections/CollectionListClient";

export const metadata: Metadata = {
  title: "My Lists",
  description: "Your own collections of films.",
};

export default async function CollectionsPage() {
  const session = await auth();
  const userId = session!.user!.id!;

  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { items: true } },
      items: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        take: 4,
        select: { watchLog: { select: { id: true, title: true, posterUrl: true } } },
      },
    },
  });

  return (
    <div className="collections-page">
      <header className="page-header">
        <h1>My Lists</h1>
        <p className="page-subtitle">Gather films into lists of your own: favourites, themes, double bills.</p>
      </header>
      <CollectionListClient
        initialCollections={collections.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          isPublic: c.isPublic,
          count: c._count.items,
          previews: c.items.map((i) => i.watchLog),
        }))}
      />
    </div>
  );
}
