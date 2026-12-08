import { prisma } from "@/lib/db";

export interface UserStats {
  totalWatched: number;
  avgRating: string | null;
  topGenre: string | null;
  thisMonth: number;
}

export async function getUserStats(userId: string): Promise<UserStats> {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [totalWatched, ratingStats, topGenreRows, thisMonth] = await Promise.all([
    prisma.watchLog.count({ where: { userId, watchStatus: "WATCHED" } }),
    prisma.watchLog.aggregate({
      where: { userId, watchStatus: "WATCHED", rating: { not: null } },
      _avg: { rating: true },
    }),
    // Counts every genre of every film, not just the first one.
    prisma.$queryRaw<{ genre: string }[]>`
      SELECT g AS genre
      FROM "watch_logs", unnest("genres") AS g
      WHERE "userId" = ${userId} AND "watchStatus" = 'WATCHED'
      GROUP BY g
      ORDER BY COUNT(*) DESC, g ASC
      LIMIT 1`,
    prisma.watchLog.count({
      where: { userId, watchStatus: "WATCHED", watchedAt: { gte: monthStart } },
    }),
  ]);

  return {
    totalWatched,
    avgRating: ratingStats._avg.rating != null ? ratingStats._avg.rating.toFixed(1) : null,
    topGenre: topGenreRows[0]?.genre ?? null,
    thisMonth,
  };
}
