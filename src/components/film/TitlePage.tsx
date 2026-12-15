import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureFilm, filmCast, filmProviders } from "@/lib/films";
import { tmdbImage, type Provider } from "@/lib/tmdb";
import { getRegion, getTimeZone } from "@/lib/locale";
import { readPreferences } from "@/lib/preferences";
import { formatDate } from "@/lib/dates";
import { toDTO } from "@/lib/dto";
import { LANGUAGES, REGIONS, type MediaType } from "@/lib/constants";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { Stars } from "@/components/StarRating";
import FilmActions from "@/components/film/FilmActions";

type Props = { params: Promise<{ tmdbId: string }> };

const getFilm = cache(async (raw: string, mediaType: MediaType) => {
  if (!/^\d{1,9}$/.test(raw)) return null;
  return ensureFilm(Number(raw), mediaType);
});

export async function titleMetadata(params: Props["params"], mediaType: MediaType): Promise<Metadata> {
  const film = await getFilm((await params).tmdbId, mediaType);
  const missing = mediaType === "tv" ? "Series not found" : "Film not found";
  return { title: film ? `${film.title}${film.year ? ` (${film.year})` : ""}` : missing };
}

function runtimeText(minutes: number) {
  const h = Math.floor(minutes / 60);
  return h ? `${h}h ${minutes % 60}m` : `${minutes}m`;
}

function ProviderGroup({ label, providers }: { label: string; providers: Provider[] }) {
  if (providers.length === 0) return null;
  return (
    <div className="provider-group">
      <h3 className="provider-group-label">{label}</h3>
      <ul className="provider-list">
        {providers.map((p) => {
          const logo = tmdbImage(p.logoPath, "w92");
          return (
            <li key={p.name} className="provider">
              {logo ? <Image src={logo} alt="" width={40} height={40} className="provider-logo" /> : null}
              <span>{p.name}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default async function TitlePage({ params, mediaType }: Props & { mediaType: MediaType }) {
  const isTv = mediaType === "tv";
  const { tmdbId: raw } = await params;
  const film = await getFilm(raw, mediaType);
  if (!film) notFound();

  const session = await auth();
  const userId = session!.user!.id!;

  const [entries, user, timeZone] = await Promise.all([
    prisma.watchLog.findMany({
      where: { userId, tmdbId: film.tmdbId, mediaType },
      orderBy: [{ watchedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { preferences: true } }),
    getTimeZone(),
  ]);
  const region = await getRegion(readPreferences(user?.preferences).region);
  const regionName = REGIONS.find((r) => r.code === region)?.name ?? region;

  const watched = entries.filter((e) => e.watchStatus === "WATCHED");
  const watchlistEntry = entries.find((e) => e.watchStatus === "TO_WATCH");
  const providers = filmProviders(film, region);
  const cast = filmCast(film);
  const backdrop = tmdbImage(film.backdropPath, "w1280");
  const posterUrl = tmdbImage(film.posterPath, "w500");
  const hasProviders = !!providers && providers.stream.length + providers.rent.length + providers.buy.length > 0;
  const ratings = watched.map((e) => e.rating).filter((r): r is number => r != null);
  const latestRating = ratings[0];

  return (
    <article className="film-page">
      <header className={`film-hero ${backdrop ? "has-backdrop" : ""}`}>
        {backdrop && <Image src={backdrop} alt="" fill priority sizes="100vw" className="film-hero-backdrop" />}
        {posterUrl && <Image src={posterUrl} alt="" fill sizes="100vw" className="hero-poster-art" />}
        <div className="film-hero-inner">
          <div className="film-hero-poster poster">
            <Poster src={posterUrl ?? entries[0]?.posterUrl ?? null} title={film.title} sizes="(max-width: 768px) 40vw, 260px" priority />
          </div>
          <div className="film-hero-info">
            <p className="eyebrow">
              {[
                isTv ? "Series" : null,
                film.year,
                isTv && film.seasons ? `${film.seasons} ${film.seasons === 1 ? "season" : "seasons"}` : null,
                film.runtime ? (isTv ? `${film.runtime}m episodes` : runtimeText(film.runtime)) : null,
                film.genres.slice(0, 3).join(" · "),
              ]
                .filter(Boolean)
                .join("  ·  ")}
            </p>
            <h1 className="film-title">{film.title}</h1>
            {film.tagline && <p className="film-tagline">{film.tagline}</p>}
            {film.directors.length > 0 && (
              <p className="film-credit">
                {isTv ? "Created by" : "Directed by"} <strong>{film.directors.join(", ")}</strong>
              </p>
            )}
            {watched.length > 0 && (
              <p className="film-you">
                <Icon name="check" size={16} />
                {watched.length === 1 ? "You've seen this" : `You've seen this ${watched.length} times`}
                {latestRating != null && (
                  <>
                    {" "}
                    · <Stars rating={latestRating} />
                  </>
                )}
              </p>
            )}
            <FilmActions
              film={{ tmdbId: film.tmdbId, mediaType, title: film.title, posterUrl, genres: film.genres }}
              trailerKey={film.trailerKey}
              watchlistEntry={watchlistEntry ? toDTO(watchlistEntry) : null}
              hasWatched={watched.length > 0}
            />
          </div>
        </div>
      </header>

      <div className="film-body">
        <div className="film-main">
          {film.overview && (
            <section className="section" aria-labelledby="overview-heading">
              <div className="section-heading">
                <h2 id="overview-heading">Story</h2>
              </div>
              <p className="film-overview">{film.overview}</p>
            </section>
          )}

          {cast.length > 0 && (
            <section className="section" aria-labelledby="cast-heading">
              <div className="section-heading">
                <h2 id="cast-heading">Cast</h2>
              </div>
              <ul className="cast-rail">
                {cast.map((c) => {
                  const photo = tmdbImage(c.profilePath, "w185");
                  return (
                    <li key={`${c.name}-${c.character}`} className="cast-member">
                      <span className="cast-photo">
                        {photo ? (
                          <Image src={photo} alt="" fill sizes="96px" />
                        ) : (
                          <span aria-hidden="true">{c.name[0]}</span>
                        )}
                      </span>
                      <span className="cast-name">{c.name}</span>
                      {c.character && <span className="cast-character">{c.character}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="section" aria-labelledby="history-heading">
            <div className="section-heading">
              <h2 id="history-heading">Your history</h2>
            </div>
            {watched.length > 0 ? (
              <ol className="history">
                {watched.map((e) => (
                  <li key={e.id} className="history-item">
                    <div className="history-date">
                      {e.watchedAt ? (
                        <>
                          <span className="history-day">{formatDate(e.watchedAt, timeZone, { day: "numeric" })}</span>
                          <span className="history-month">
                            {formatDate(e.watchedAt, timeZone, { month: "short", year: "numeric" })}
                          </span>
                        </>
                      ) : (
                        <span className="history-month">Undated</span>
                      )}
                    </div>
                    <div className="history-body">
                      <p className="history-meta">
                        {e.rewatch && <span className="badge badge-violet">Rewatch</span>}
                        {e.rating != null && <Stars rating={e.rating} />}
                        {e.platform && <span>{e.platform}</span>}
                      </p>
                      {e.reviewText && <p className="history-review">{e.reviewText}</p>}
                      {e.emotions.length > 0 && (
                        <ul className="tag-list">
                          {e.emotions.map((em) => (
                            <li key={em} className="tag">
                              {em}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="section-empty">
                {watchlistEntry ? "It's on your watchlist. Log it once you've seen it." : `You haven't logged this ${isTv ? "series" : "film"} yet.`}
              </p>
            )}
          </section>
        </div>

        <aside className="film-side" aria-labelledby="where-heading">
          <div className="side-card">
            <h2 id="where-heading" className="side-card-title">
              <Icon name="tv" size={18} /> Where to watch
            </h2>
            <p className="side-card-sub">
              In {regionName} · <Link href="/profile#region">change</Link>
            </p>
            {hasProviders ? (
              <>
                <ProviderGroup label="Stream" providers={providers!.stream} />
                <ProviderGroup label="Rent" providers={providers!.rent} />
                <ProviderGroup label="Buy" providers={providers!.buy} />
                {providers!.link && (
                  <a href={providers!.link} target="_blank" rel="noopener noreferrer" className="side-card-link">
                    All options on TMDb <Icon name="external" size={14} />
                  </a>
                )}
              </>
            ) : (
              <p className="section-empty">Not streaming in {regionName} right now.</p>
            )}
            <p className="attribution">Streaming data from JustWatch via TMDb.</p>
          </div>
          {film.releaseDate && (
            <div className="side-card">
              <h2 className="side-card-title">
                <Icon name="calendar" size={18} /> {isTv ? "First aired" : "Released"}
              </h2>
              <p>
                {formatDate(`${film.releaseDate}T12:00:00Z`, "UTC", { day: "numeric", month: "long", year: "numeric" })}
              </p>
              {isTv && film.episodes ? (
                <p className="side-card-sub">
                  {film.episodes} episodes{film.status ? ` · ${film.status}` : ""}
                </p>
              ) : null}
            </div>
          )}
          {film.language && (
            <div className="side-card">
              <h2 className="side-card-title">
                <Icon name="globe" size={18} /> Original language
              </h2>
              <p>{LANGUAGES.find((l) => l.code === film.language)?.name ?? film.language.toUpperCase()}</p>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
