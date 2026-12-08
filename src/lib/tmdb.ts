import { GENRE_MAP } from "@/lib/constants";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

interface TMDbMovie {
  id: number;
  title: string;
  release_date: string;
  poster_path: string | null;
  overview: string;
  genre_ids: number[];
  vote_average: number;
}

export interface TMDbSearchResult {
  id: number;
  title: string;
  year: string;
  posterUrl: string | null;
  overview: string;
  genres: string[];
}

// Small in-memory cache per server instance.
const searchCache = new Map<string, { data: TMDbSearchResult[]; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;
const CACHE_MAX = 100;

function getApiKey(): string | null {
  return process.env.TMDB_API_KEY || null;
}

export async function searchMovies(query: string): Promise<TMDbSearchResult[]> {
  const apiKey = getApiKey();
  if (!apiKey) return [];

  const cacheKey = query.toLowerCase().trim();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const url = new URL(`${TMDB_BASE_URL}/search/movie`);
  url.search = new URLSearchParams({
    api_key: apiKey,
    query,
    include_adult: "false",
    language: "en-US",
    page: "1",
  }).toString();

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    console.error(`TMDb search failed: ${res.status}`);
    return [];
  }

  const json = await res.json();
  const results: TMDbSearchResult[] = (json.results || [])
    .slice(0, 10)
    .map((m: TMDbMovie) => ({
      id: m.id,
      title: m.title,
      year: m.release_date ? m.release_date.split("-")[0] : "",
      posterUrl: m.poster_path ? `${TMDB_IMAGE_BASE}/w500${m.poster_path}` : null,
      overview: m.overview,
      genres: (m.genre_ids || []).map((id) => GENRE_MAP[id]).filter(Boolean),
    }));

  if (searchCache.size >= CACHE_MAX) {
    const oldest = searchCache.keys().next().value;
    if (oldest) searchCache.delete(oldest);
  }
  searchCache.set(cacheKey, { data: results, timestamp: Date.now() });

  return results;
}
