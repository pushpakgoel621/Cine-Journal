import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserStats } from "@/lib/stats";
import { getFilmMap, filmFor, filmMinutes, filmProviders } from "@/lib/films";
import { getTitleList, tmdbImage } from "@/lib/tmdb";
import { getRegion, getTimeZone } from "@/lib/locale";
import { readPreferences } from "@/lib/preferences";
import { dayKey, formatDate, monthName, startOfMonth, startOfYear, zonedParts } from "@/lib/dates";
import { toDTO } from "@/lib/dto";
import { HALL_OF_FAME_MIN_RATING, titleHref, titleKey } from "@/lib/constants";
import Poster from "@/components/Poster";
import { RotatingBackdrop, type HeroSlide } from "@/components/HeroCarousel";
import PosterMarquee, { type MarqueeItem } from "@/components/PosterMarquee";
import StatsRow from "@/components/StatsRow";
import Icon from "@/components/Icon";
import { Stars } from "@/components/StarRating";
import {
  FilmBackfill,
  LogFilmButton,
  MarkSeenButton,
} from "@/components/dashboard/DashboardActions";

export const metadata: Metadata = { title: "Home" };

function greeting(hour: number) {
  return hour < 5 ? "Late show" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user!.id!;
  const timeZone = await getTimeZone();
  const now = new Date();
  const { year, month, day, hour } = zonedParts(now, timeZone);
  const monthStart = startOfMonth(year, month, timeZone);
  const yearStart = startOfYear(year, timeZone);

  const [user, watchlist, hallOfFame, latest, thisMonth, yearLogs, missingFilms, stats] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { displayName: true, preferences: true } }),
    prisma.watchLog.findMany({
      where: { userId, watchStatus: "TO_WATCH" },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.watchLog.findMany({
      where: { userId, watchStatus: "WATCHED", rating: { gte: HALL_OF_FAME_MIN_RATING }, rewatch: false },
      orderBy: [{ rating: "desc" }, { watchedAt: { sort: "desc", nulls: "last" } }],
      take: 10,
    }),
    prisma.watchLog.findFirst({
      where: { userId, watchStatus: "WATCHED" },
      orderBy: [{ watchedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    }),
    prisma.watchLog.findMany({
      where: { userId, watchStatus: "WATCHED", watchedAt: { gte: monthStart } },
      orderBy: { watchedAt: "asc" },
    }),
    prisma.watchLog.findMany({
      where: { userId, watchStatus: "WATCHED", watchedAt: { gte: yearStart } },
      select: { tmdbId: true, mediaType: true, genres: true },
    }),
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) AS count FROM "watch_logs" w
      LEFT JOIN "films" f ON f."tmdbId" = w."tmdbId" AND f."mediaType" = w."mediaType"
      WHERE w."userId" = ${userId} AND w."tmdbId" IS NOT NULL AND f."tmdbId" IS NULL`,
    getUserStats(userId, timeZone),
  ]);

  const region = await getRegion(readPreferences(user?.preferences).region);
  const films = await getFilmMap([...(latest ? [latest] : []), ...watchlist, ...yearLogs]);

  const firstName = user?.displayName.split(" ")[0] ?? "cinephile";
  const isNewUser = stats.totalWatched === 0 && watchlist.length === 0;
  const todayKey = dayKey(now, timeZone);

  // Watchlist films with details, for Tonight's Pick, Up Next and Coming Soon.
  const watchlistCards = watchlist.map((log) => {
    const film = filmFor(films, log);
    const providers = film ? filmProviders(film, region) : null;
    return {
      log: toDTO(log),
      film,
      year: film?.year ?? null,
      runtime: film?.runtime ?? null,
      backdropUrl: tmdbImage(film?.backdropPath, "w780"),
      overview: film?.overview ?? null,
      stream: (providers?.stream ?? []).map((p) => ({ name: p.name, logoUrl: tmdbImage(p.logoPath, "w92") })),
    };
  });
  const released = watchlistCards.filter((c) => !c.film?.releaseDate || c.film.releaseDate <= todayKey);
  const comingSoon = watchlistCards
    .filter((c) => c.film?.releaseDate && c.film.releaseDate > todayKey)
    .sort((a, b) => a.film!.releaseDate!.localeCompare(b.film!.releaseDate!));
  // A continuous reel: up next, then favourites, then this month. Topped up with
  // what's trending so it always fills the screen, even for a new account.
  const reelSeen = new Set<string>();
  const reel: MarqueeItem[] = [];
  const addReel = (
    log: { tmdbId: number | null; mediaType: "movie" | "tv"; title: string; posterUrl: string | null },
    meta?: string
  ) => {
    if (log.tmdbId == null || !log.posterUrl) return;
    const key = titleKey(log.mediaType, log.tmdbId);
    if (reelSeen.has(key)) return;
    reelSeen.add(key);
    reel.push({ key, href: titleHref(log.mediaType, log.tmdbId), title: log.title, posterUrl: log.posterUrl, meta });
  };
  for (const c of released) addReel(c.log, "On your watchlist");
  for (const l of hallOfFame) addReel(l, "Hall of Fame");
  for (const l of [...thisMonth].reverse()) addReel(l, "Watched this month");
  const trending = await getTitleList("trending", "movie", region).catch(() => null);
  let reelIsTrending = false;
  if (reel.length < 14) {
    for (const m of trending?.results ?? []) {
      const key = titleKey(m.mediaType, m.tmdbId);
      if (!m.posterUrl || reelSeen.has(key)) continue;
      reelSeen.add(key);
      reel.push({ key, href: titleHref(m.mediaType, m.tmdbId), title: m.title, posterUrl: m.posterUrl, meta: "Trending" });
    }
    reelIsTrending = true;
  }

  // The year so far.
  const yearMinutes = yearLogs.reduce((sum, l) => {
    const film = filmFor(films, l);
    return sum + (film ? filmMinutes(film) : 0);
  }, 0);
  const genreCounts = new Map<string, number>();
  for (const l of yearLogs) for (const g of l.genres) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
  const yearTopGenre = [...genreCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];

  const latestFilm = latest ? filmFor(films, latest) : undefined;
  const heroBackdrop = tmdbImage(latestFilm?.backdropPath, "w1280");
  const heroPoster = tmdbImage(latestFilm?.posterPath, "w780");

  // Backdrops that rotate behind the greeting: your latest watch, your watchlist, then what's trending.
  const heroSlides: HeroSlide[] = [];
  const heroSeen = new Set<string>();
  const addSlide = (s: HeroSlide) => {
    if (!s.backdropUrl || heroSeen.has(s.key)) return;
    heroSeen.add(s.key);
    heroSlides.push(s);
  };
  if (latest?.tmdbId != null) {
    addSlide({
      key: titleKey(latest.mediaType, latest.tmdbId),
      title: latest.title,
      href: titleHref(latest.mediaType, latest.tmdbId),
      backdropUrl: heroBackdrop,
      posterUrl: heroPoster,
      meta: "last watched",
    });
  }
  for (const c of released.slice(0, 5)) {
    if (c.log.tmdbId == null) continue;
    const f = c.film;
    addSlide({
      key: titleKey(c.log.mediaType, c.log.tmdbId),
      title: c.log.title,
      href: titleHref(c.log.mediaType, c.log.tmdbId),
      backdropUrl: c.backdropUrl,
      posterUrl: tmdbImage(f?.posterPath, "w780"),
      meta: "on your watchlist",
    });
  }
  for (const m of (trending?.results ?? []).slice(0, 8)) {
    addSlide({
      key: titleKey(m.mediaType, m.tmdbId),
      title: m.title,
      href: titleHref(m.mediaType, m.tmdbId),
      backdropUrl: m.backdropUrl,
      posterUrl: m.posterUrl?.replace("/w342/", "/w780/") ?? null,
      meta: "trending",
    });
  }

  return (
    <div className="dashboard">
      {Number(missingFilms[0]?.count ?? 0) > 0 && <FilmBackfill />}

      <section className={`hero ${heroSlides.length ? "has-backdrop" : ""}`} aria-labelledby="hero-heading">
        <RotatingBackdrop slides={heroSlides.slice(0, 8)} caption="Now showing" />
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">
              {formatDate(now, timeZone, { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 id="hero-heading" className="hero-title">
              {greeting(hour)}, <span className="gradient-text">{firstName}</span>
            </h1>
            {latest ? (
              <p className="hero-sub">
                Last up on your screen:{" "}
                {latest.tmdbId != null ? (
                  <Link href={titleHref(latest.mediaType, latest.tmdbId)} className="hero-film-link">
                    {latest.title}
                  </Link>
                ) : (
                  <strong>{latest.title}</strong>
                )}
                {latest.watchedAt && <> · {formatDate(latest.watchedAt, timeZone, { day: "numeric", month: "short" })}</>}
                {latest.rating != null && (
                  <>
                    {" "}
                    · <Stars rating={latest.rating} className="hero-stars" />
                  </>
                )}
              </p>
            ) : (
              <p className="hero-sub">Your screening room is ready. Log a film or start a watchlist.</p>
            )}
            <div className="hero-actions">
              <LogFilmButton />
              <Link href="/discover" className="btn btn-secondary">
                <Icon name="compass" size={18} />
                Discover
              </Link>
            </div>
          </div>
        </div>
      </section>

      {reel.length > 0 && (
        <section className="section reel" aria-labelledby="reel-heading">
          <div className="section-heading">
            <h2 id="reel-heading">{reelIsTrending && released.length === 0 ? "Trending now" : "Your reel"}</h2>
            <Link href="/discover" className="section-link">
              Discover <Icon name="chevronRight" size={16} />
            </Link>
          </div>
          <PosterMarquee items={reel.slice(0, 40)} label="Films and series for you" size="lg" />
        </section>
      )}

      {isNewUser ? (
        <section className="welcome-card">
          <h2>Roll the opening credits</h2>
          <p>
            Log a film you&apos;ve seen with a rating and how it made you feel, or build a watchlist from
            what&apos;s trending. Your stats, diary and year in review fill in as you go.
          </p>
          <div className="empty-actions">
            <LogFilmButton label="Log your first film" />
            <Link href="/discover" className="btn btn-secondary">
              <Icon name="compass" size={18} />
              Browse what&apos;s trending
            </Link>
          </div>
        </section>
      ) : (
        <>
          <StatsRow stats={stats} />

          <section className="section" aria-labelledby="upnext-heading">
            <div className="section-heading">
              <h2 id="upnext-heading">Up next</h2>
              <span className="section-count">{watchlist.length}{watchlist.length === 40 ? "+" : ""}</span>
              <Link href="/watchlist" className="section-link">
                Watchlist <Icon name="chevronRight" size={16} />
              </Link>
            </div>
            {released.length > 0 ? (
              <ul className="rail" aria-label="Watchlist films">
                {released.slice(0, 16).map(({ log, runtime, stream }) => (
                  <li key={log.id} className="rail-item">
                    <div className="rail-poster poster">
                      <Poster src={log.posterUrl} title={log.title} sizes="(max-width: 768px) 45vw, 240px" />
                      {stream[0] && (
                        <span className="rail-provider" title={`Streaming on ${stream[0].name}`}>
                          {stream[0].logoUrl ? (
                            <Image src={stream[0].logoUrl} alt={stream[0].name} width={22} height={22} />
                          ) : (
                            stream[0].name
                          )}
                        </span>
                      )}
                      <div className="rail-overlay">
                        <MarkSeenButton log={log} className="btn btn-primary btn-sm" label="Seen it" />
                        {log.tmdbId != null && (
                          <Link href={titleHref(log.mediaType, log.tmdbId)} className="btn btn-secondary btn-sm">
                            Details
                          </Link>
                        )}
                      </div>
                    </div>
                    <span className="rail-title">{log.title}</span>
                    <span className="rail-meta">
                      {runtime ? `${Math.floor(runtime / 60)}h ${runtime % 60}m` : log.genres[0] ?? "Film"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="section-empty">
                Nothing queued. <Link href="/discover">Find something to watch</Link>.
              </p>
            )}
          </section>

          {comingSoon.length > 0 && (
            <section className="section" aria-labelledby="soon-heading">
              <div className="section-heading">
                <h2 id="soon-heading">Coming soon from your watchlist</h2>
              </div>
              <ul className="soon-list">
                {comingSoon.slice(0, 6).map(({ log, film }) => {
                  const date = film!.releaseDate!;
                  const daysAway = Math.round(
                    (Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) -
                      Date.UTC(year, month - 1, day)) /
                      86400000
                  );
                  return (
                    <li key={log.id}>
                      <Link href={titleHref(film!.mediaType, film!.tmdbId)} className="soon-item">
                        <span className="soon-thumb poster">
                          <Poster src={log.posterUrl} title={log.title} sizes="48px" />
                        </span>
                        <span className="soon-text">
                          <span className="soon-title">{log.title}</span>
                          <span className="soon-date">
                            {formatDate(`${date}T12:00:00Z`, "UTC", { day: "numeric", month: "long", year: "numeric" })}
                          </span>
                        </span>
                        <span className="soon-countdown">
                          <Icon name="bell" size={14} />
                          {daysAway === 1 ? "Tomorrow" : `${daysAway} days`}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="section" aria-labelledby="hof-heading">
              <div className="section-heading">
                <h2 id="hof-heading">Hall of Fame</h2>
                {hallOfFame.length > 0 && (
                  <Link href="/library?sort=rating" className="section-link">
                    All ratings <Icon name="chevronRight" size={16} />
                  </Link>
                )}
              </div>
              {hallOfFame.length > 0 ? (
                <ol className="ranked">
                  {hallOfFame.map((log, i) => {
                    const inner = (
                      <>
                        <span className="ranked-number" aria-hidden="true">
                          {i + 1}
                        </span>
                        <span className="ranked-poster poster">
                          <Poster src={log.posterUrl} title={log.title} sizes="(max-width: 768px) 45vw, 240px" priority={i < 4} />
                        </span>
                        <span className="ranked-title">{log.title}</span>
                        <Stars rating={log.rating ?? 0} />
                      </>
                    );
                    return (
                      <li key={log.id} className="ranked-item">
                        {log.tmdbId != null ? (
                          <Link href={titleHref(log.mediaType, log.tmdbId)} className="ranked-link">
                            {inner}
                          </Link>
                        ) : (
                          <div className="ranked-link">{inner}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="section-empty">Films you rate 4½ stars or more take their place here.</p>
              )}
            </section>

          <section className="section" aria-labelledby="strip-heading">
            <div className="section-heading">
              <h2 id="strip-heading">{monthName(month)} on film</h2>
              <span className="section-count">{thisMonth.length}</span>
              <Link href="/diary" className="section-link">
                Diary <Icon name="chevronRight" size={16} />
              </Link>
            </div>
            {thisMonth.length > 0 ? (
              <div className="film-strip">
                <ol className="film-strip-frames">
                  {thisMonth.map((log) => (
                    <li key={log.id} className="film-strip-frame">
                      <span className="film-strip-day">
                        {log.watchedAt ? zonedParts(log.watchedAt, timeZone).day : ""}
                      </span>
                      <span className="film-strip-poster poster">
                        <Poster src={log.posterUrl} title={log.title} sizes="110px" />
                      </span>
                      <span className="visually-hidden">
                        {log.title}
                        {log.rating != null ? `, ${log.rating} stars` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <p className="section-empty">No films logged in {monthName(month)} yet.</p>
            )}
          </section>

          <section className="year-card" aria-labelledby="year-heading">
            <div>
              <p className="eyebrow eyebrow-cyan">Year in review</p>
              <h2 id="year-heading" className="year-card-title">
                Your {year} in film
              </h2>
            </div>
            <dl className="year-card-stats">
              <div>
                <dt>Films</dt>
                <dd>{yearLogs.length}</dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>{Math.round(yearMinutes / 60)}</dd>
              </div>
              <div>
                <dt>Top genre</dt>
                <dd className="year-card-word">{yearTopGenre ?? "—"}</dd>
              </div>
            </dl>
            <Link href={`/recap/${year}`} className="btn btn-primary">
              See your recap <Icon name="chevronRight" size={18} />
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
