import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";

export function jsonError(error: string, status: number, details?: unknown) {
  return NextResponse.json(details ? { error, details } : { error }, { status });
}

/** The signed-in user's id, or a 401 response to return as-is. */
export async function requireUserId(): Promise<string | NextResponse> {
  const session = await auth();
  return session?.user?.id ?? jsonError("Unauthorized", 401);
}

/** Parses and validates a JSON body, or returns a 400 response to return as-is. */
export async function parseBody<T extends z.ZodType>(
  request: NextRequest,
  schema: T
): Promise<z.infer<T> | NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    return jsonError("Validation failed", 400, z.flattenError(result.error));
  }
  return result.data;
}

/** True for Prisma's unique-constraint error (P2002). */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "P2002"
  );
}
