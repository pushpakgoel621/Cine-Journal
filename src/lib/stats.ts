import { prisma } from "@/lib/db";
import { dayKey, startOfMonth, weekStreak, zonedParts } from "@/lib/dates";

export interface UserStats {
  totalWatched: number;
  avgRating: string | null;
  topGenre: string | null;
  thisMonth: number;
  /** Total runtime of watched films (rewatches included), in hours. */
  hoursWatched: number;
  /** Consecutive weeks with at least one film. */
  weekStreak: number;
}

export async function getUserStats(userId: string, timeZone = "UTC"): Promise<UserStats> {
  const now = new Date();
  const { year, month } = zonedParts(now, timeZone);
  const monthStart = startOfMonth(year, month, timeZone);

  const [totalWatched, ratingStats, topGenreRows, thisMonth, runtimeRows, dates] = await Promise.all([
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
    prisma.$queryRaw<{ minutes: bigint | null }[]>`
      SELECT SUM(f."runtime" * CASE WHEN f."mediaType" = 'tv' THEN COALESCE(f."episodes", 1) ELSE 1 END) AS minutes
      FROM "watch_logs" w
      JOIN "films" f ON f."tmdbId" = w."tmdbId" AND f."mediaType" = w."mediaType"
      WHERE w."userId" = ${userId} AND w."watchStatus" = 'WATCHED'`,
    // Only the last year matters for a streak.
    prisma.watchLog.findMany({
      where: {
        userId,
        watchStatus: "WATCHED",
        watchedAt: { gte: new Date(now.getTime() - 400 * 86400000) },
      },
      select: { watchedAt: true },
    }),
  ]);

  const keys = dates.flatMap((d) => (d.watchedAt ? [dayKey(d.watchedAt, timeZone)] : []));

  return {
    totalWatched,
    avgRating: ratingStats._avg.rating != null ? ratingStats._avg.rating.toFixed(1) : null,
    topGenre: topGenreRows[0]?.genre ?? null,
    thisMonth,
    hoursWatched: Math.round(Number(runtimeRows[0]?.minutes ?? 0) / 60),
    weekStreak: weekStreak(keys, dayKey(now, timeZone)),
  };
}
