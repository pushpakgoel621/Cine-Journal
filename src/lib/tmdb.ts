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

// ---------------------------------------------------------------------------
// Film details and lists

export type ImageSize = "w92" | "w185" | "w342" | "w500" | "w780" | "w1280" | "original";

/** Full image URL for a TMDb image path, or null. */
export function tmdbImage(path: string | null | undefined, size: ImageSize = "w500"): string | null {
  return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
}

export interface CastMember {
  name: string;
  character: string;
  profilePath: string | null;
}

export interface Provider {
  name: string;
  logoPath: string | null;
}

export interface RegionProviders {
  link: string | null;
  stream: Provider[];
  rent: Provider[];
  buy: Provider[];
}

export interface FilmDetails {
  tmdbId: number;
  title: string;
  releaseDate: string | null;
  year: number | null;
  runtime: number | null;
  overview: string | null;
  tagline: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  genres: string[];
  directors: string[];
  cast: CastMember[];
  trailerKey: string | null;
  /** Where to watch, keyed by two-letter region code. */
  providers: Record<string, RegionProviders>;
}

async function tmdbFetch(path: string, params: Record<string, string> = {}, revalidate = 3600) {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.search = new URLSearchParams({ api_key: apiKey, language: "en-US", ...params }).toString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate } });
    if (!res.ok) {
      console.error(`TMDb ${path} failed: ${res.status}`);
      return null;
    }
    return await res.json();
  } catch (error) {
    console.error(`TMDb ${path} failed:`, error);
    return null;
  }
}

type RawProvider = { provider_name: string; logo_path: string | null };

function mapProviders(list: RawProvider[] | undefined): Provider[] {
  return (list ?? []).slice(0, 8).map((p) => ({ name: p.provider_name, logoPath: p.logo_path }));
}

/** Details, credits, trailer and where-to-watch for one film, in a single request. */
export async function fetchFilmDetails(tmdbId: number): Promise<FilmDetails | null> {
  const json = await tmdbFetch(
    `/movie/${tmdbId}`,
    { append_to_response: "credits,videos,watch/providers" },
    0
  );
  if (!json?.id) return null;

  const videos: { site: string; type: string; key: string; official: boolean }[] = json.videos?.results ?? [];
  const trailer =
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer") ??
    videos.find((v) => v.site === "YouTube" && v.type === "Teaser");

  const rawProviders: Record<string, { link?: string; flatrate?: RawProvider[]; rent?: RawProvider[]; buy?: RawProvider[] }> =
    json["watch/providers"]?.results ?? {};
  const providers: Record<string, RegionProviders> = {};
  for (const [region, p] of Object.entries(rawProviders)) {
    providers[region] = {
      link: p.link ?? null,
      stream: mapProviders(p.flatrate),
      rent: mapProviders(p.rent),
      buy: mapProviders(p.buy),
    };
  }

  const releaseDate: string | null = json.release_date || null;
  return {
    tmdbId: json.id,
    title: json.title,
    releaseDate,
    year: releaseDate ? Number(releaseDate.slice(0, 4)) : null,
    runtime: json.runtime || null,
    overview: json.overview || null,
    tagline: json.tagline || null,
    posterPath: json.poster_path ?? null,
    backdropPath: json.backdrop_path ?? null,
    genres: (json.genres ?? []).map((g: { name: string }) => g.name),
    directors: (json.credits?.crew ?? [])
      .filter((c: { job: string }) => c.job === "Director")
      .map((c: { name: string }) => c.name)
      .slice(0, 3),
    cast: (json.credits?.cast ?? []).slice(0, 12).map((c: { name: string; character: string; profile_path: string | null }) => ({
      name: c.name,
      character: c.character,
      profilePath: c.profile_path,
    })),
    trailerKey: trailer?.key ?? null,
    providers,
  };
}

export interface ListMovie {
  tmdbId: number;
  title: string;
  year: string;
  releaseDate: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  overview: string;
  genres: string[];
}

export type MovieListKind = "trending" | "now_playing" | "upcoming" | "top_rated";

/** A TMDb list (trending this week, now playing or upcoming in a region, top rated). */
export async function getMovieList(kind: MovieListKind, region: string): Promise<ListMovie[]> {
  const path = kind === "trending" ? "/trending/movie/week" : `/movie/${kind}`;
  const params: Record<string, string> = kind === "trending" ? {} : { region, page: "1" };
  const json = await tmdbFetch(path, params, kind === "trending" ? 3600 : 6 * 3600);
  let results: (TMDbMovie & { backdrop_path: string | null })[] = json?.results ?? [];

  // TMDb's upcoming list can include films that are already out; keep only future dates.
  if (kind === "upcoming") {
    const today = new Date().toISOString().slice(0, 10);
    results = results
      .filter((m) => m.release_date && m.release_date >= today)
      .sort((a, b) => a.release_date.localeCompare(b.release_date));
  }

  return results.slice(0, 20).map((m) => ({
    tmdbId: m.id,
    title: m.title,
    year: m.release_date ? m.release_date.split("-")[0] : "",
    releaseDate: m.release_date || null,
    posterUrl: tmdbImage(m.poster_path, "w342"),
    backdropUrl: tmdbImage(m.backdrop_path, "w1280"),
    overview: m.overview,
    genres: (m.genre_ids || []).map((id) => GENRE_MAP[id]).filter(Boolean),
  }));
}
