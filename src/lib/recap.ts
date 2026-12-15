import { prisma } from "@/lib/db";
import { filmFor, filmMinutes, getFilmMap } from "@/lib/films";
import type { MediaType } from "@/lib/constants";
import { startOfYear, zonedParts } from "@/lib/dates";

export interface RecapFilm {
  id: string;
  tmdbId: number | null;
  mediaType: MediaType;
  title: string;
  posterUrl: string | null;
  rating: number | null;
}

export interface Recap {
  year: number;
  films: number;
  rewatches: number;
  hours: number;
  avgRating: string | null;
  byMonth: number[];
  busiestMonth: number | null;
  topGenres: { name: string; count: number }[];
  topDirectors: { name: string; count: number }[];
  topFeelings: { name: string; count: number }[];
  topPlatform: string | null;
  topRated: RecapFilm[];
  longest: (RecapFilm & { runtime: number }) | null;
  first: RecapFilm | null;
  latest: RecapFilm | null;
}

function top(counts: Map<string, number>, n: number) {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([name, count]) => ({ name, count }));
}

function bump(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

/** Everything the year-in-review page and its share image show. */
export async function getRecap(userId: string, year: number, timeZone: string): Promise<Recap> {
  const logs = await prisma.watchLog.findMany({
    where: {
      userId,
      watchStatus: "WATCHED",
      watchedAt: { gte: startOfYear(year, timeZone), lt: startOfYear(year + 1, timeZone) },
    },
    orderBy: { watchedAt: "asc" },
  });
  const films = await getFilmMap(logs);

  const byMonth = Array.from({ length: 12 }, () => 0);
  const genres = new Map<string, number>();
  const directors = new Map<string, number>();
  const feelings = new Map<string, number>();
  const platforms = new Map<string, number>();
  let minutes = 0;
  let longest: Recap["longest"] = null;

  const asFilm = (l: (typeof logs)[number]): RecapFilm => ({
    id: l.id,
    tmdbId: l.tmdbId,
    mediaType: l.mediaType,
    title: l.title,
    posterUrl: l.posterUrl,
    rating: l.rating,
  });

  for (const l of logs) {
    byMonth[zonedParts(l.watchedAt!, timeZone).month - 1] += 1;
    for (const g of l.genres) bump(genres, g);
    for (const e of l.emotions) bump(feelings, e);
    if (l.platform) bump(platforms, l.platform);
    const film = filmFor(films, l);
    if (film) {
      minutes += filmMinutes(film);
      if (!l.rewatch) for (const d of film.directors) bump(directors, d);
      if (film.mediaType === "movie" && film.runtime && (!longest || film.runtime > longest.runtime)) {
        longest = { ...asFilm(l), runtime: film.runtime };
      }
    }
  }

  const rated = logs.filter((l) => l.rating != null);
  const maxMonth = Math.max(...byMonth);

  return {
    year,
    films: logs.length,
    rewatches: logs.filter((l) => l.rewatch).length,
    hours: Math.round(minutes / 60),
    avgRating: rated.length ? (rated.reduce((s, l) => s + l.rating!, 0) / rated.length).toFixed(1) : null,
    byMonth,
    busiestMonth: maxMonth > 0 ? byMonth.indexOf(maxMonth) + 1 : null,
    topGenres: top(genres, 5),
    topDirectors: top(directors, 3).filter((d) => d.count > 1),
    topFeelings: top(feelings, 5),
    topPlatform: top(platforms, 1)[0]?.name ?? null,
    topRated: [...rated]
      .sort((a, b) => b.rating! - a.rating! || b.watchedAt!.getTime() - a.watchedAt!.getTime())
      .slice(0, 5)
      .map(asFilm),
    longest,
    first: logs[0] ? asFilm(logs[0]) : null,
    latest: logs.length ? asFilm(logs[logs.length - 1]) : null,
  };
}
