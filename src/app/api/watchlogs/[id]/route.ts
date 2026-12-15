import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { WatchLogUpdateSchema } from "@/lib/validations";
import { jsonError, parseBody, requireUserId } from "@/lib/api";
import { ensureFilm } from "@/lib/films";

type RouteParams = { params: Promise<{ id: string }> };

// Another user's entry answers 404, so ids can't be probed for existence.
async function findOwned(id: string, userId: string) {
  return prisma.watchLog.findFirst({ where: { id, userId } });
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const watchLog = await findOwned((await params).id, userId);
  if (!watchLog) return jsonError("Not found", 404);
  return NextResponse.json(watchLog);
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const { id } = await params;
  const existing = await findOwned(id, userId);
  if (!existing) return jsonError("Not found", 404);

  const data = await parseBody(request, WatchLogUpdateSchema);
  if (data instanceof NextResponse) return data;

  const { watchedAt, genres, ...rest } = data;
  const update: Prisma.WatchLogUpdateInput = { ...rest };

  if (genres) {
    update.genres = genres;
    update.genre = genres[0] ?? null;
  }

  const status = data.watchStatus ?? existing.watchStatus;
  if (status === "TO_WATCH") {
    // Unwatched films have no watch date or rating.
    update.watchedAt = null;
    update.rating = null;
    update.rewatch = false;
  } else if (watchedAt) {
    update.watchedAt = new Date(watchedAt);
  } else if (!existing.watchedAt) {
    update.watchedAt = new Date();
  }

  const updated = await prisma.watchLog.update({ where: { id }, data: update });
  const { tmdbId, mediaType } = updated;
  if (tmdbId != null && (tmdbId !== existing.tmdbId || mediaType !== existing.mediaType)) {
    after(() => ensureFilm(tmdbId, mediaType).catch(() => null));
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const { count } = await prisma.watchLog.deleteMany({
    where: { id: (await params).id, userId },
  });
  if (count === 0) return jsonError("Not found", 404);
  return NextResponse.json({ success: true });
}
