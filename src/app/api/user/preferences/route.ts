import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { PreferencesSchema } from "@/lib/validations";
import { parseBody, requireUserId } from "@/lib/api";
import { readPreferences } from "@/lib/preferences";

// Merges the given preferences (region, custom feeling tags) into the user's saved ones.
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
  // A null region means "detect it from the browser" again.
  if (merged.region === null) delete merged.region;

  await prisma.user.update({
    where: { id: userId },
    data: { preferences: merged as Prisma.InputJsonObject },
  });

  return NextResponse.json(merged);
}
