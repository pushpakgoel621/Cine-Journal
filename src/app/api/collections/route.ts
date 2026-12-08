import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CollectionCreateSchema } from "@/lib/validations";
import { jsonError, parseBody, requireUserId } from "@/lib/api";

export async function GET() {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
  });

  return NextResponse.json(collections);
}

export async function POST(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const data = await parseBody(request, CollectionCreateSchema);
  if (data instanceof NextResponse) return data;

  try {
    const collection = await prisma.collection.create({
      data: { ...data, description: data.description || null, userId },
      include: { _count: { select: { items: true } } },
    });
    return NextResponse.json(collection, { status: 201 });
  } catch (error) {
    console.error("Failed to create collection:", error);
    return jsonError("Could not create the list", 500);
  }
}
