import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CollectionItemRemoveSchema, CollectionItemSchema } from "@/lib/validations";
import { isUniqueViolation, jsonError, parseBody, requireUserId } from "@/lib/api";

type RouteParams = { params: Promise<{ id: string }> };

async function findOwnedCollection(id: string, userId: string) {
  return prisma.collection.findFirst({ where: { id, userId }, select: { id: true } });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const { id } = await params;
  if (!(await findOwnedCollection(id, userId))) return jsonError("List not found", 404);

  const data = await parseBody(request, CollectionItemSchema);
  if (data instanceof NextResponse) return data;

  const watchLog = await prisma.watchLog.findFirst({
    where: { id: data.watchLogId, userId },
    select: { id: true },
  });
  if (!watchLog) return jsonError("Invalid watch log", 400);

  try {
    let order = data.order;
    if (order == null) {
      const last = await prisma.collectionItem.aggregate({
        where: { collectionId: id },
        _max: { order: true },
      });
      order = (last._max.order ?? 0) + 1;
    }

    const item = await prisma.collectionItem.create({
      data: { collectionId: id, watchLogId: data.watchLogId, order },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) return jsonError("Already in this list", 409);
    console.error("Failed to add to collection:", error);
    return jsonError("Could not add to the list", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const { id } = await params;
  if (!(await findOwnedCollection(id, userId))) return jsonError("List not found", 404);

  const data = await parseBody(request, CollectionItemRemoveSchema);
  if (data instanceof NextResponse) return data;

  const { count } = await prisma.collectionItem.deleteMany({
    where: { collectionId: id, watchLogId: data.watchLogId },
  });
  if (count === 0) return jsonError("Not in this list", 404);
  return NextResponse.json({ success: true });
}
