import { prisma } from "@/lib/db";
import type { Film, Prisma } from "@/generated/prisma/client";
import { fetchFilmDetails, type CastMember, type RegionProviders } from "@/lib/tmdb";

// Film details change rarely, but where-to-watch does: refresh about weekly.
const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export function isStale(film: Pick<Film, "fetchedAt">) {
  return Date.now() - film.fetchedAt.getTime() > STALE_AFTER_MS;
}

/** Fetches a film from TMDb and saves it to the shared cache. Returns null if TMDb fails. */
export async function refreshFilm(tmdbId: number): Promise<Film | null> {
  const details = await fetchFilmDetails(tmdbId);
  if (!details) return null;

  const data = {
    title: details.title,
    releaseDate: details.releaseDate,
    year: details.year,
    runtime: details.runtime,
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
    where: { tmdbId },
    create: { tmdbId, ...data },
    update: data,
  });
}

/**
 * The cached film, fetched from TMDb when missing or stale. If TMDb can't be
 * reached, a stale copy is still returned.
 */
export async function ensureFilm(tmdbId: number): Promise<Film | null> {
  const cached = await prisma.film.findUnique({ where: { tmdbId } });
  if (cached && !isStale(cached)) return cached;
  return (await refreshFilm(tmdbId)) ?? cached;
}

export function filmCast(film: Film): CastMember[] {
  return Array.isArray(film.cast) ? (film.cast as unknown as CastMember[]) : [];
}

export function filmProviders(film: Film, region: string): RegionProviders | null {
  const all = film.providers as unknown as Record<string, RegionProviders> | null;
  return all?.[region] ?? null;
}

/** Films for the given TMDb ids, keyed by id. */
export async function getFilmMap(tmdbIds: (number | null)[]) {
  const ids = [...new Set(tmdbIds.filter((id): id is number => id != null))];
  if (ids.length === 0) return new Map<number, Film>();
  const films = await prisma.film.findMany({ where: { tmdbId: { in: ids } } });
  return new Map(films.map((f) => [f.tmdbId, f]));
}
