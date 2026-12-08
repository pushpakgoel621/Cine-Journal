import { NextRequest, NextResponse } from "next/server";
import { searchMovies } from "@/lib/tmdb";
import { jsonError, requireUserId } from "@/lib/api";

// Signed-in users only, so the TMDb API key's quota can't be used by anyone on the internet.
export async function GET(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 100) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchMovies(query);
    return NextResponse.json({ results });
  } catch (error) {
    console.error("TMDb search error:", error);
    return jsonError("Search failed", 502);
  }
}
