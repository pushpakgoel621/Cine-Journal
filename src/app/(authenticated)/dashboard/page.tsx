import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserStats } from "@/lib/stats";
import { HALL_OF_FAME_MIN_RATING, type WatchLogDTO } from "@/lib/constants";
import Poster from "@/components/Poster";
import StatsRow from "@/components/StatsRow";
import { Stars } from "@/components/StarRating";
import { LogFilmButton, WatchlistReminders } from "@/components/dashboard/DashboardActions";

export const metadata: Metadata = { title: "Dashboard" };

function toDTO<T extends { watchedAt: Date | null; createdAt: Date }>(log: T) {
  return { ...log, watchedAt: log.watchedAt?.toISOString() ?? null, createdAt: log.createdAt.toISOString() };
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user!.id!;

  const [user, reminders, hallOfFame, latest, stats] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } }),
    prisma.watchLog.findMany({
      where: { userId, watchStatus: "TO_WATCH" },
      orderBy: { createdAt: "asc" },
      take: 5,
    }),
    prisma.watchLog.findMany({
      where: { userId, watchStatus: "WATCHED", rating: { gte: HALL_OF_FAME_MIN_RATING } },
      orderBy: [{ rating: "desc" }, { watchedAt: { sort: "desc", nulls: "last" } }],
      take: 12,
    }),
    prisma.watchLog.findFirst({
      where: { userId, watchStatus: "WATCHED" },
      orderBy: [{ watchedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    }),
    getUserStats(userId),
  ]);

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  const firstName = user?.displayName.split(" ")[0] ?? "cinephile";
  const isNewUser = stats.totalWatched === 0 && reminders.length === 0;

  return (
    <div className="dashboard">
      <header className="page-header page-header-row page-header-ruled">
        <div>
          <p className="eyebrow">{today}</p>
          <h1>
            {greeting()}, <em className="accent-text">{firstName}</em>
          </h1>
        </div>
        <LogFilmButton />
      </header>

      {isNewUser ? (
        <section className="welcome-card">
          <h2>Your diary is waiting</h2>
          <p>
            Log a film you&apos;ve seen, how it made you feel and where you watched it — or add one you
            mean to see. Everything you write stays here for you to look back on.
          </p>
          <LogFilmButton label="Write your first entry" />
        </section>
      ) : (
        <>
          <StatsRow stats={stats} />

          <section className="section" aria-labelledby="hof-heading">
            <div className="section-heading">
              <h2 id="hof-heading">Hall of Fame</h2>
              <span className="section-rule" aria-hidden="true" />
              {hallOfFame.length > 0 && (
                <Link href="/library?sort=rating" className="section-link">
                  See all
                </Link>
              )}
            </div>
            {hallOfFame.length > 0 ? (
              <div className="shelf">
                {hallOfFame.map((log, i) => (
                  <figure key={log.id} className="shelf-item">
                    <div className="poster-frame">
                      <div className="poster">
                        <Poster src={log.posterUrl} title={log.title} sizes="180px" priority={i < 5} />
                      </div>
                    </div>
                    <figcaption>
                      <span className="shelf-title">{log.title}</span>
                      <Stars rating={log.rating ?? 0} />
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="section-empty">Films you rate 4½ stars or more will be kept here.</p>
            )}
          </section>

          <div className="dashboard-columns">
            <section className="section" aria-labelledby="latest-heading">
              <div className="section-heading">
                <h2 id="latest-heading">Latest entry</h2>
                <span className="section-rule" aria-hidden="true" />
              </div>
              {latest ? (
                <article className="journal-entry">
                  <div className="journal-entry-poster poster-frame">
                    <div className="poster">
                      <Poster src={latest.posterUrl} title={latest.title} sizes="120px" />
                    </div>
                  </div>
                  <div className="journal-entry-body">
                    <p className="eyebrow">
                      {latest.watchedAt?.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      {latest.platform ? ` · ${latest.platform}` : ""}
                    </p>
                    <h3 className="journal-entry-title">{latest.title}</h3>
                    {latest.rating != null && <Stars rating={latest.rating} />}
                    {latest.reviewText && <p className="journal-entry-review">{latest.reviewText}</p>}
                    {latest.emotions.length > 0 && (
                      <p className="journal-entry-feelings">Felt {latest.emotions.join(" · ").toLowerCase()}</p>
                    )}
                  </div>
                </article>
              ) : (
                <p className="section-empty">Nothing logged yet. Mark a watchlist film as seen to start.</p>
              )}
            </section>

            <section className="section" aria-labelledby="watchlist-heading">
              <div className="section-heading">
                <h2 id="watchlist-heading">Still to see</h2>
                <span className="section-rule" aria-hidden="true" />
                {reminders.length > 0 && (
                  <Link href="/library?status=TO_WATCH" className="section-link">
                    All
                  </Link>
                )}
              </div>
              {reminders.length > 0 ? (
                <WatchlistReminders logs={reminders.map(toDTO) as WatchLogDTO[]} />
              ) : (
                <p className="section-empty">Your watchlist is empty. Add films you mean to see.</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
