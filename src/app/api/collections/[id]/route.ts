import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { CollectionUpdateSchema } from "@/lib/validations";
import { jsonError, parseBody, requireUserId } from "@/lib/api";

type RouteParams = { params: Promise<{ id: string }> };

// Fields of a watch log that are safe to show to other people (no review text).
const PUBLIC_LOG_FIELDS = {
  id: true,
  title: true,
  posterUrl: true,
  genre: true,
  genres: true,
  rating: true,
  watchStatus: true,
  watchedAt: true,
} as const;

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const session = await auth();

  const collection = await prisma.collection.findUnique({
    where: { id },
    include: {
      user: { select: { displayName: true, username: true, image: true } },
      items: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        include: { watchLog: { select: PUBLIC_LOG_FIELDS } },
      },
    },
  });

  const isOwner = !!collection && session?.user?.id === collection.userId;
  // Private lists answer 404 to everyone but their owner.
  if (!collection || (!collection.isPublic && !isOwner)) {
    return jsonError("Not found", 404);
  }

  return NextResponse.json(collection);
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const { id } = await params;
  const existing = await prisma.collection.findFirst({ where: { id, userId } });
  if (!existing) return jsonError("Not found", 404);

  const data = await parseBody(request, CollectionUpdateSchema);
  if (data instanceof NextResponse) return data;

  const updated = await prisma.collection.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const { count } = await prisma.collection.deleteMany({
    where: { id: (await params).id, userId },
  });
  if (count === 0) return jsonError("Not found", 404);
  return NextResponse.json({ success: true });
}
