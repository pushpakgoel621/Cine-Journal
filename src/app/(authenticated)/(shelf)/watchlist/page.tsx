import type { Metadata } from "next";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readPreferences } from "@/lib/preferences";
import LibraryClient from "@/components/library/LibraryClient";
import { GridSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Watchlist" };

export default async function WatchlistPage() {
  const session = await auth();
  const userId = session!.user!.id!;

  const [collections, user] = await Promise.all([
    prisma.collection.findMany({
      where: { userId },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { preferences: true } }),
  ]);

  return (
    // LibraryClient reads the URL's search params, which needs a Suspense boundary.
    <Suspense fallback={<GridSkeleton count={12} />}>
      <LibraryClient
        collections={collections}
        customTags={readPreferences(user?.preferences).customTags ?? []}
        mode="watchlist"
      />
    </Suspense>
  );
}
