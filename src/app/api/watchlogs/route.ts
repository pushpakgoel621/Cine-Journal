import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { WatchLogCreateSchema } from "@/lib/validations";
import { jsonError, parseBody, requireUserId } from "@/lib/api";
import { ensureFilm } from "@/lib/films";

const SORT_FIELDS = ["createdAt", "watchedAt", "rating", "title"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const NULLABLE_SORT_FIELDS: SortField[] = ["watchedAt", "rating"];

export async function GET(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const params = request.nextUrl.searchParams;
  const cursor = params.get("cursor");
  const limit = Math.min(Math.max(parseInt(params.get("limit") || "20", 10) || 20, 1), 50);
  const sortParam = params.get("sortBy") as SortField;
  const sortBy: SortField = SORT_FIELDS.includes(sortParam) ? sortParam : "createdAt";
  const sortOrder: Prisma.SortOrder = params.get("sortOrder") === "asc" ? "asc" : "desc";

  const where: Prisma.WatchLogWhereInput = { userId };
  const status = params.get("status");
  if (status === "WATCHED" || status === "TO_WATCH") where.watchStatus = status;
  const genre = params.get("genre");
  if (genre) where.genres = { has: genre };
  const emotion = params.get("emotion");
  if (emotion) where.emotions = { has: emotion };
  const platform = params.get("platform");
  if (platform) where.platform = platform;
  const tmdbId = Number(params.get("tmdbId"));
  if (Number.isInteger(tmdbId) && tmdbId > 0) where.tmdbId = tmdbId;
  const mediaType = params.get("mediaType") ?? params.get("type");
  if (mediaType === "movie" || mediaType === "tv") where.mediaType = mediaType;
  const q = params.get("q")?.trim();
  if (q) where.title = { contains: q, mode: "insensitive" };

  // Empty values always go last, and id breaks ties so cursor paging never skips or repeats.
  const orderBy: Prisma.WatchLogOrderByWithRelationInput[] = [
    NULLABLE_SORT_FIELDS.includes(sortBy)
      ? { [sortBy]: { sort: sortOrder, nulls: "last" } }
      : { [sortBy]: sortOrder },
    { id: sortOrder },
  ];

  const [watchLogs, total] = await Promise.all([
    prisma.watchLog.findMany({
      where,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy,
    }),
    cursor ? Promise.resolve(null) : prisma.watchLog.count({ where }),
  ]);

  let nextCursor: string | null = null;
  if (watchLogs.length > limit) {
    watchLogs.pop();
    nextCursor = watchLogs[watchLogs.length - 1].id;
  }

  return NextResponse.json({ data: watchLogs, nextCursor, total });
}

export async function POST(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const data = await parseBody(request, WatchLogCreateSchema);
  if (data instanceof NextResponse) return data;

  const isWatched = data.watchStatus === "WATCHED";

  if (data.tmdbId != null) {
    const earlier = await prisma.watchLog.findMany({
      where: { userId, tmdbId: data.tmdbId, mediaType: data.mediaType },
      select: { watchStatus: true },
    });
    // One watchlist entry per film is enough.
    if (!isWatched && earlier.some((l) => l.watchStatus === "TO_WATCH")) {
      return jsonError("That title is already on your watchlist", 409);
    }
    // Logging a film you've logged before counts as a rewatch.
    if (isWatched && earlier.some((l) => l.watchStatus === "WATCHED")) data.rewatch = true;
  }

  try {
    const watchLog = await prisma.watchLog.create({
      data: {
        ...data,
        userId,
        genre: data.genres[0] ?? null,
        rating: isWatched ? data.rating : null,
        rewatch: isWatched ? data.rewatch : false,
        watchedAt: isWatched ? (data.watchedAt ? new Date(data.watchedAt) : new Date()) : null,
      },
    });
    // Cache the film's details (backdrop, runtime, cast…) without holding up the response.
    const { tmdbId, mediaType } = watchLog;
    if (tmdbId != null) after(() => ensureFilm(tmdbId, mediaType).catch(() => null));
    return NextResponse.json(watchLog, { status: 201 });
  } catch (error) {
    console.error("Failed to create watch log:", error);
    return jsonError("Could not save the entry", 500);
  }
}
