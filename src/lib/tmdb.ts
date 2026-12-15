import { GENRE_MAP, type MediaType } from "@/lib/constants";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

// TMDb's movie and series records name the same things differently.
interface TMDbItem {
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  overview: string;
  genre_ids?: number[];
  vote_average?: number;
  original_language?: string;
  media_type?: string;
}

export interface TMDbSearchResult {
  id: number;
  mediaType: MediaType;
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

function itemTitle(m: TMDbItem) {
  return m.title ?? m.name ?? "";
}

function itemDate(m: TMDbItem) {
  return m.release_date || m.first_air_date || "";
}

function itemGenres(m: TMDbItem) {
  return (m.genre_ids || []).map((id) => GENRE_MAP[id]).filter(Boolean);
}

/** Movies and series matching a title, in any language. */
export async function searchTitles(query: string): Promise<TMDbSearchResult[]> {
  const apiKey = getApiKey();
  if (!apiKey) return [];

  const cacheKey = query.toLowerCase().trim();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const url = new URL(`${TMDB_BASE_URL}/search/multi`);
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
  const results: TMDbSearchResult[] = ((json.results || []) as TMDbItem[])
    .filter((m) => m.media_type === "movie" || m.media_type === "tv")
    .slice(0, 10)
    .map((m) => ({
      id: m.id,
      mediaType: m.media_type as MediaType,
      title: itemTitle(m),
      year: itemDate(m).split("-")[0],
      posterUrl: m.poster_path ? `${TMDB_IMAGE_BASE}/w500${m.poster_path}` : null,
      overview: m.overview,
      genres: itemGenres(m),
    }));

  if (searchCache.size >= CACHE_MAX) {
    const oldest = searchCache.keys().next().value;
    if (oldest) searchCache.delete(oldest);
  }
  searchCache.set(cacheKey, { data: results, timestamp: Date.now() });

  return results;
}

// ---------------------------------------------------------------------------
// Title details and lists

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
  mediaType: MediaType;
  title: string;
  releaseDate: string | null;
  year: number | null;
  runtime: number | null;
  seasons: number | null;
  episodes: number | null;
  status: string | null;
  language: string | null;
  overview: string | null;
  tagline: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  genres: string[];
  /** Directors for a movie, creators for a series. */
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

/** Details, credits, trailer and where-to-watch for one movie or series, in a single request. */
export async function fetchFilmDetails(tmdbId: number, mediaType: MediaType = "movie"): Promise<FilmDetails | null> {
  const isTv = mediaType === "tv";
  const json = await tmdbFetch(
    `/${mediaType}/${tmdbId}`,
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

  const releaseDate: string | null = (isTv ? json.first_air_date : json.release_date) || null;
  const episodeRuntime: number | undefined = isTv
    ? json.episode_run_time?.[0] ?? json.last_episode_to_air?.runtime
    : json.runtime;
  const makers: string[] = isTv
    ? (json.created_by ?? []).map((c: { name: string }) => c.name)
    : (json.credits?.crew ?? [])
        .filter((c: { job: string }) => c.job === "Director")
        .map((c: { name: string }) => c.name);

  return {
    tmdbId: json.id,
    mediaType,
    title: (isTv ? json.name : json.title) ?? "",
    releaseDate,
    year: releaseDate ? Number(releaseDate.slice(0, 4)) : null,
    runtime: episodeRuntime || null,
    seasons: isTv ? json.number_of_seasons ?? null : null,
    episodes: isTv ? json.number_of_episodes ?? null : null,
    status: isTv ? json.status ?? null : null,
    language: json.original_language ?? null,
    overview: json.overview || null,
    tagline: json.tagline || null,
    posterPath: json.poster_path ?? null,
    backdropPath: json.backdrop_path ?? null,
    genres: (json.genres ?? []).map((g: { name: string }) => g.name),
    directors: makers.slice(0, 3),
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
  mediaType: MediaType;
  title: string;
  year: string;
  releaseDate: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  overview: string;
  genres: string[];
  voteAverage: number | null;
  language: string | null;
}

function toListMovie(m: TMDbItem, mediaType: MediaType): ListMovie {
  const date = itemDate(m);
  return {
    tmdbId: m.id,
    mediaType,
    title: itemTitle(m),
    year: date ? date.split("-")[0] : "",
    releaseDate: date || null,
    posterUrl: tmdbImage(m.poster_path, "w342"),
    backdropUrl: tmdbImage(m.backdrop_path, "w1280"),
    overview: m.overview,
    genres: itemGenres(m),
    voteAverage: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
    language: m.original_language ?? null,
  };
}

export type ListKind = "trending" | "popular" | "top_rated" | "now_playing" | "upcoming" | "airing_today" | "on_the_air";

/** The lists TMDb has for each type. */
export const LIST_KINDS: Record<MediaType, ListKind[]> = {
  movie: ["trending", "popular", "now_playing", "upcoming", "top_rated"],
  tv: ["trending", "popular", "airing_today", "on_the_air", "top_rated"],
};

export const LIST_LABELS: Record<ListKind, string> = {
  trending: "Trending this week",
  popular: "Popular",
  top_rated: "All-time greats",
  now_playing: "In cinemas",
  upcoming: "Coming soon",
  airing_today: "Airing today",
  on_the_air: "On the air",
};

export interface TitlePage {
  results: ListMovie[];
  page: number;
  totalPages: number;
}

/** A TMDb list (trending this week, popular, now playing, top rated…) for movies or series. */
export async function getTitleList(
  kind: ListKind,
  mediaType: MediaType,
  region: string,
  page = 1
): Promise<TitlePage> {
  const path = kind === "trending" ? `/trending/${mediaType}/week` : `/${mediaType}/${kind}`;
  const params: Record<string, string> = { page: String(page) };
  if (kind !== "trending") params.region = region;
  const json = await tmdbFetch(path, params, kind === "trending" ? 3600 : 6 * 3600);
  let results: TMDbItem[] = json?.results ?? [];

  // TMDb's upcoming list can include films that are already out; keep only future dates.
  if (kind === "upcoming") {
    const today = new Date().toISOString().slice(0, 10);
    results = results
      .filter((m) => m.release_date && m.release_date >= today)
      .sort((a, b) => (a.release_date ?? "").localeCompare(b.release_date ?? ""));
  }

  return {
    results: results.map((m) => toListMovie(m, mediaType)),
    page: json?.page ?? page,
    totalPages: Math.min(json?.total_pages ?? 1, 500),
  };
}

export interface DiscoverFilters {
  mediaType: MediaType;
  genre?: number;
  language?: string;
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  runtime?: "short" | "medium" | "long";
  sort: "popularity.desc" | "vote_average.desc" | "date.desc" | "date.asc" | "revenue.desc";
  region: string;
  page: number;
}

/** Titles matching a set of filters, straight from TMDb's discover endpoint. */
export async function discoverTitles(f: DiscoverFilters): Promise<TitlePage> {
  const isTv = f.mediaType === "tv";
  const dateField = isTv ? "first_air_date" : "primary_release_date";
  const sortField = f.sort === "date.desc" || f.sort === "date.asc" ? `${dateField}.${f.sort.slice(5)}` : f.sort;

  const params: Record<string, string> = {
    include_adult: "false",
    page: String(f.page),
    sort_by: isTv && sortField === "revenue.desc" ? "popularity.desc" : sortField,
    watch_region: f.region,
  };
  if (f.genre) params.with_genres = String(f.genre);
  if (f.language) params.with_original_language = f.language;
  if (f.yearFrom) params[`${dateField}.gte`] = `${f.yearFrom}-01-01`;
  if (f.yearTo) params[`${dateField}.lte`] = `${f.yearTo}-12-31`;
  if (f.minRating) params["vote_average.gte"] = String(f.minRating);
  // Without enough votes, a single 10/10 would top "highest rated".
  if (f.sort === "vote_average.desc" || f.minRating) params["vote_count.gte"] = "200";
  if (f.sort === "date.desc") params[`${dateField}.lte`] = params[`${dateField}.lte`] ?? new Date().toISOString().slice(0, 10);
  if (f.runtime === "short") params["with_runtime.lte"] = "90";
  if (f.runtime === "medium") {
    params["with_runtime.gte"] = "90";
    params["with_runtime.lte"] = "120";
  }
  if (f.runtime === "long") params["with_runtime.gte"] = "120";

  const json = await tmdbFetch(`/discover/${f.mediaType}`, params, 3600);
  const results: TMDbItem[] = json?.results ?? [];
  return {
    results: results.map((m) => toListMovie(m, f.mediaType)),
    page: json?.page ?? f.page,
    totalPages: Math.min(json?.total_pages ?? 1, 500),
  };
}
