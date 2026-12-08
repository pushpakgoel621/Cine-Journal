import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ProfileUpdateSchema } from "@/lib/validations";
import { isUniqueViolation, jsonError, parseBody, requireUserId } from "@/lib/api";

export async function PUT(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const data = await parseBody(request, ProfileUpdateSchema);
  if (data instanceof NextResponse) return data;

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        displayName: true,
        username: true,
        email: true,
        image: true,
        coverImage: true,
      },
    });
    return NextResponse.json(updatedUser);
  } catch (error) {
    // The unique index decides; checking first would race with another request.
    if (isUniqueViolation(error)) return jsonError("That username is already taken", 409);
    console.error("Profile update error:", error);
    return jsonError("Could not update your profile", 500);
  }
}
