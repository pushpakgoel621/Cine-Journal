import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUserId } from "@/lib/api";
import { refreshFilm } from "@/lib/films";

const BATCH = 6;

/**
 * Caches TMDb details for a few of the user's films that don't have them yet.
 * The dashboard calls this repeatedly until `remaining` is 0.
 */
export async function POST() {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const missing = await prisma.$queryRaw<{ tmdbId: number; mediaType: "movie" | "tv" }[]>`
    SELECT DISTINCT w."tmdbId", w."mediaType"::text AS "mediaType"
    FROM "watch_logs" w
    LEFT JOIN "films" f ON f."tmdbId" = w."tmdbId" AND f."mediaType" = w."mediaType"
    WHERE w."userId" = ${userId} AND w."tmdbId" IS NOT NULL AND f."tmdbId" IS NULL
    ORDER BY w."tmdbId", "mediaType"
    LIMIT ${BATCH + 1}`;

  const batch = missing.slice(0, BATCH);
  const results = await Promise.all(batch.map((m) => refreshFilm(m.tmdbId, m.mediaType).catch(() => null)));
  const fetched = results.filter(Boolean).length;

  // If TMDb is failing, stop rather than have the browser retry forever.
  const remaining = fetched === 0 ? 0 : missing.length > BATCH ? missing.length - BATCH : 0;
  return NextResponse.json({ fetched, remaining });
}
