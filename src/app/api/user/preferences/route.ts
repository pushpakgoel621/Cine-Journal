import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { PreferencesSchema } from "@/lib/validations";
import { parseBody, requireUserId } from "@/lib/api";
import { readPreferences } from "@/lib/preferences";
import { THEME_COOKIE } from "@/lib/constants";

// Merges the given preferences (theme, custom feeling tags) into the user's saved ones.
export async function PUT(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const data = await parseBody(request, PreferencesSchema);
  if (data instanceof NextResponse) return data;

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { preferences: true },
  });
  const merged = { ...readPreferences(user.preferences), ...data };
  if (merged.customTags) merged.customTags = [...new Set(merged.customTags)];

  await prisma.user.update({
    where: { id: userId },
    data: { preferences: merged as Prisma.InputJsonObject },
  });

  const response = NextResponse.json(merged);
  if (data.theme) {
    response.cookies.set(THEME_COOKIE, data.theme, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return response;
}
