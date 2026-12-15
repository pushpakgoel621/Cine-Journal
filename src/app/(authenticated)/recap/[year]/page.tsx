import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getRecap, type RecapFilm } from "@/lib/recap";
import { getTimeZone } from "@/lib/locale";
import { monthName, zonedParts } from "@/lib/dates";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { Stars } from "@/components/StarRating";
import { titleHref } from "@/lib/constants";

type Props = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Your ${(await params).year} in film` };
}

function FilmLink({ film, children, className }: { film: RecapFilm; children: React.ReactNode; className: string }) {
  return film.tmdbId != null ? (
    <Link href={titleHref(film.mediaType, film.tmdbId)} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

export default async function RecapPage({ params }: Props) {
  const raw = (await params).year;
  const timeZone = await getTimeZone();
  const thisYear = zonedParts(new Date(), timeZone).year;
  if (!/^\d{4}$/.test(raw) || Number(raw) < 1900 || Number(raw) > thisYear) notFound();
  const year = Number(raw);

  const session = await auth();
  const recap = await getRecap(session!.user!.id!, year, timeZone);
  const maxMonth = Math.max(1, ...recap.byMonth);

  return (
    <div className="recap">
      <header className="recap-hero">
        <p className="eyebrow eyebrow-cyan">Year in review</p>
        <h1 className="recap-title">
          Your <span className="gradient-text">{year}</span> in film
        </h1>
        <div className="recap-nav">
          <Link href={`/recap/${year - 1}`} className="btn btn-ghost btn-sm">
            <Icon name="chevronLeft" size={16} /> {year - 1}
          </Link>
          {year < thisYear && (
            <Link href={`/recap/${year + 1}`} className="btn btn-ghost btn-sm">
              {year + 1} <Icon name="chevronRight" size={16} />
            </Link>
          )}
        </div>
      </header>

      {recap.films === 0 ? (
        <div className="empty-state">
          <Icon name="film" size={32} />
          <p>No films logged in {year}.</p>
          {year === thisYear && (
            <Link href="/discover" className="btn btn-primary">
              Find something to watch
            </Link>
          )}
        </div>
      ) : (
        <>
          <dl className="recap-big">
            <div className="recap-big-stat stat-coral">
              <dt>Films watched</dt>
              <dd>{recap.films}</dd>
              {recap.rewatches > 0 && <span className="recap-big-note">incl. {recap.rewatches} rewatches</span>}
            </div>
            <div className="recap-big-stat stat-cyan">
              <dt>Hours in the dark</dt>
              <dd>{recap.hours}</dd>
            </div>
            <div className="recap-big-stat stat-gold">
              <dt>Average rating</dt>
              <dd>{recap.avgRating ?? "—"}</dd>
            </div>
            <div className="recap-big-stat stat-violet">
              <dt>Top genre</dt>
              <dd className="recap-word">{recap.topGenres[0]?.name ?? "—"}</dd>
            </div>
          </dl>

          <div className="recap-share">
            <a href={`/recap/${year}/image`} download={`cinejournal-${year}.png`} className="btn btn-primary">
              <Icon name="download" size={18} />
              Download share card
            </a>
            <a href={`/recap/${year}/image`} target="_blank" rel="noopener" className="btn btn-secondary">
              Preview
            </a>
          </div>

          <section className="section" aria-labelledby="months-heading">
            <div className="section-heading">
              <h2 id="months-heading">Month by month</h2>
              {recap.busiestMonth && (
                <span className="section-note">Busiest: {monthName(recap.busiestMonth)}</span>
              )}
            </div>
            <ol className="month-bars">
              {recap.byMonth.map((count, i) => (
                <li key={i} className="month-bar">
                  <span className="month-bar-count">{count || ""}</span>
                  <span
                    className={`month-bar-fill ${count === maxMonth ? "is-max" : ""}`}
                    style={{ height: `${Math.max(4, (count / maxMonth) * 100)}%` }}
                  />
                  <span className="month-bar-label">
                    <Link href={`/diary?month=${year}-${String(i + 1).padStart(2, "0")}`}>
                      {monthName(i + 1).slice(0, 3)}
                    </Link>
                  </span>
                  <span className="visually-hidden">
                    {monthName(i + 1)}: {count} films
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {recap.topRated.length > 0 && (
            <section className="section" aria-labelledby="best-heading">
              <div className="section-heading">
                <h2 id="best-heading">Your top {recap.topRated.length}</h2>
              </div>
              <ol className="ranked">
                {recap.topRated.map((f, i) => (
                  <li key={f.id} className="ranked-item">
                    <FilmLink film={f} className="ranked-link">
                      <span className="ranked-number" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="ranked-poster poster">
                        <Poster src={f.posterUrl} title={f.title} sizes="120px" />
                      </span>
                      <span className="ranked-title">{f.title}</span>
                      <Stars rating={f.rating ?? 0} />
                    </FilmLink>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="recap-grid">
            {recap.topGenres.length > 0 && (
              <section className="side-card">
                <h2 className="side-card-title">Genres</h2>
                <ol className="bar-list">
                  {recap.topGenres.map((g) => (
                    <li key={g.name}>
                      <span className="bar-list-name">{g.name}</span>
                      <span className="bar-list-bar" style={{ width: `${(g.count / recap.topGenres[0].count) * 100}%` }} />
                      <span className="bar-list-count">{g.count}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {recap.topFeelings.length > 0 && (
              <section className="side-card">
                <h2 className="side-card-title">How they made you feel</h2>
                <ul className="tag-list">
                  {recap.topFeelings.map((f) => (
                    <li key={f.name} className="tag">
                      {f.name} <span className="tag-count">×{f.count}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="side-card">
              <h2 className="side-card-title">Highlights</h2>
              <dl className="facts">
                {recap.first && (
                  <div>
                    <dt>First film of the year</dt>
                    <dd>{recap.first.title}</dd>
                  </div>
                )}
                {recap.latest && recap.latest.id !== recap.first?.id && (
                  <div>
                    <dt>Most recent</dt>
                    <dd>{recap.latest.title}</dd>
                  </div>
                )}
                {recap.longest && (
                  <div>
                    <dt>Longest sit</dt>
                    <dd>
                      {recap.longest.title} · {Math.floor(recap.longest.runtime / 60)}h {recap.longest.runtime % 60}m
                    </dd>
                  </div>
                )}
                {recap.topDirectors[0] && (
                  <div>
                    <dt>Most-watched director</dt>
                    <dd>
                      {recap.topDirectors[0].name} · {recap.topDirectors[0].count} films
                    </dd>
                  </div>
                )}
                {recap.topPlatform && (
                  <div>
                    <dt>Watched most on</dt>
                    <dd>{recap.topPlatform}</dd>
                  </div>
                )}
              </dl>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
