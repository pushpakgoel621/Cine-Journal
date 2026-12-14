import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getMovieList, type ListMovie, type MovieListKind } from "@/lib/tmdb";
import { getRegion } from "@/lib/locale";
import { readPreferences } from "@/lib/preferences";
import { formatDate } from "@/lib/dates";
import { REGIONS } from "@/lib/constants";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import QuickAddButton from "@/components/discover/QuickAddButton";

export const metadata: Metadata = { title: "Discover" };

function Rail({
  title,
  movies,
  states,
  showDate = false,
}: {
  title: string;
  movies: ListMovie[];
  states: Map<number, "watchlist" | "watched">;
  showDate?: boolean;
}) {
  if (movies.length === 0) return null;
  const id = `rail-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section-heading">
        <h2 id={id}>{title}</h2>
      </div>
      <ul className="rail">
        {movies.map((m) => (
          <li key={m.tmdbId} className="rail-item">
            <div className="rail-poster poster">
              <Link href={`/film/${m.tmdbId}`} className="rail-link" aria-label={`${m.title}${m.year ? ` (${m.year})` : ""}`}>
                <Poster src={m.posterUrl} title={m.title} sizes="(max-width: 768px) 45vw, 240px" />
              </Link>
              <QuickAddButton movie={m} initialState={states.get(m.tmdbId) ?? "none"} />
            </div>
            <span className="rail-title">{m.title}</span>
            <span className="rail-meta">
              {showDate && m.releaseDate
                ? formatDate(`${m.releaseDate}T12:00:00Z`, "UTC", { day: "numeric", month: "short" })
                : [m.year, m.genres[0]].filter(Boolean).join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function DiscoverPage() {
  const session = await auth();
  const userId = session!.user!.id!;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { preferences: true } });
  const region = await getRegion(readPreferences(user?.preferences).region);
  const regionName = REGIONS.find((r) => r.code === region)?.name ?? region;

  const kinds: MovieListKind[] = ["trending", "now_playing", "upcoming", "top_rated"];
  const [trending, nowPlaying, upcoming, topRated] = await Promise.all(kinds.map((k) => getMovieList(k, region)));

  const allIds = [...trending, ...nowPlaying, ...upcoming, ...topRated].map((m) => m.tmdbId);
  const mine = await prisma.watchLog.findMany({
    where: { userId, tmdbId: { in: allIds } },
    select: { tmdbId: true, watchStatus: true },
  });
  const states = new Map<number, "watchlist" | "watched">();
  for (const l of mine) {
    if (l.tmdbId == null) continue;
    if (l.watchStatus === "WATCHED") states.set(l.tmdbId, "watched");
    else if (!states.has(l.tmdbId)) states.set(l.tmdbId, "watchlist");
  }

  const spotlight = trending.find((m) => m.backdropUrl && states.get(m.tmdbId) !== "watched") ?? trending[0];
  const nothing = trending.length + nowPlaying.length + upcoming.length + topRated.length === 0;

  return (
    <div className="discover">
      {spotlight && (
        <section className="spotlight" aria-labelledby="spotlight-heading">
          {spotlight.backdropUrl && (
            <Image src={spotlight.backdropUrl} alt="" fill priority sizes="100vw" className="spotlight-backdrop" />
          )}
          {spotlight.posterUrl && <Image src={spotlight.posterUrl} alt="" fill sizes="100vw" className="hero-poster-art" />}
          <div className="spotlight-inner">
            <p className="eyebrow eyebrow-cyan">
              <Icon name="sparkle" size={14} /> Trending this week
            </p>
            <h1 id="spotlight-heading" className="spotlight-title">
              {spotlight.title}
            </h1>
            <p className="spotlight-meta">{[spotlight.year, spotlight.genres.slice(0, 3).join(" · ")].filter(Boolean).join("  ·  ")}</p>
            {spotlight.overview && <p className="spotlight-overview">{spotlight.overview}</p>}
            <div className="hero-actions">
              <Link href={`/film/${spotlight.tmdbId}`} className="btn btn-primary">
                <Icon name="play" size={18} />
                Details &amp; trailer
              </Link>
            </div>
          </div>
        </section>
      )}

      {nothing ? (
        <div className="empty-state">
          <Icon name="compass" size={32} />
          <p>Couldn&apos;t reach the film database right now. Try again in a moment.</p>
        </div>
      ) : (
        <>
          <Rail title="Trending this week" movies={trending} states={states} />
          <Rail title={`In cinemas in ${regionName}`} movies={nowPlaying} states={states} />
          <Rail title={`Coming soon to ${regionName}`} movies={upcoming} states={states} showDate />
          <Rail title="All-time greats" movies={topRated} states={states} />
          <p className="attribution">
            Film data from TMDb. Region: {regionName} · <Link href="/profile#region">change</Link>
          </p>
        </>
      )}
    </div>
  );
}
