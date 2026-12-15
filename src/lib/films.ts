import { prisma } from "@/lib/db";
import type { Film, Prisma } from "@/generated/prisma/client";
import { titleKey, type MediaType } from "@/lib/constants";
import { fetchFilmDetails, type CastMember, type RegionProviders } from "@/lib/tmdb";

// Film details change rarely, but where-to-watch does: refresh about weekly.
const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export function isStale(film: Pick<Film, "fetchedAt">) {
  return Date.now() - film.fetchedAt.getTime() > STALE_AFTER_MS;
}

/** Fetches a film from TMDb and saves it to the shared cache. Returns null if TMDb fails. */
export async function refreshFilm(tmdbId: number, mediaType: MediaType = "movie"): Promise<Film | null> {
  const details = await fetchFilmDetails(tmdbId, mediaType);
  if (!details) return null;

  const data = {
    title: details.title,
    releaseDate: details.releaseDate,
    year: details.year,
    runtime: details.runtime,
    seasons: details.seasons,
    episodes: details.episodes,
    status: details.status,
    language: details.language,
    overview: details.overview,
    tagline: details.tagline,
    posterPath: details.posterPath,
    backdropPath: details.backdropPath,
    genres: details.genres,
    directors: details.directors,
    cast: details.cast as unknown as Prisma.InputJsonArray,
    trailerKey: details.trailerKey,
    providers: details.providers as unknown as Prisma.InputJsonObject,
    fetchedAt: new Date(),
  };
  return prisma.film.upsert({
    where: { tmdbId_mediaType: { tmdbId, mediaType } },
    create: { tmdbId, mediaType, ...data },
    update: data,
  });
}

/**
 * The cached film, fetched from TMDb when missing or stale. If TMDb can't be
 * reached, a stale copy is still returned.
 */
export async function ensureFilm(tmdbId: number, mediaType: MediaType = "movie"): Promise<Film | null> {
  const cached = await prisma.film.findUnique({ where: { tmdbId_mediaType: { tmdbId, mediaType } } });
  if (cached && !isStale(cached)) return cached;
  return (await refreshFilm(tmdbId, mediaType)) ?? cached;
}

export function filmCast(film: Film): CastMember[] {
  return Array.isArray(film.cast) ? (film.cast as unknown as CastMember[]) : [];
}

export function filmProviders(film: Film, region: string): RegionProviders | null {
  const all = film.providers as unknown as Record<string, RegionProviders> | null;
  return all?.[region] ?? null;
}

/** Cached films for the given logs, keyed by `titleKey(mediaType, tmdbId)`. */
export async function getFilmMap(logs: { tmdbId: number | null; mediaType: MediaType }[]) {
  const ids = [...new Set(logs.flatMap((l) => (l.tmdbId != null ? [l.tmdbId] : [])))];
  if (ids.length === 0) return new Map<string, Film>();
  const films = await prisma.film.findMany({ where: { tmdbId: { in: ids } } });
  return new Map(films.map((f) => [titleKey(f.mediaType, f.tmdbId), f]));
}

/** The cached film for a log, if there is one. */
export function filmFor(films: Map<string, Film>, log: { tmdbId: number | null; mediaType: MediaType }) {
  return log.tmdbId != null ? films.get(titleKey(log.mediaType, log.tmdbId)) : undefined;
}

/** Total watch time of a title in minutes: a movie's runtime, or every episode of a series. */
export function filmMinutes(film: Pick<Film, "mediaType" | "runtime" | "episodes">) {
  if (!film.runtime) return 0;
  return film.mediaType === "tv" ? film.runtime * (film.episodes ?? 1) : film.runtime;
}
