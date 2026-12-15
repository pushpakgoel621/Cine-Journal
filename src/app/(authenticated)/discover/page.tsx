import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  discoverTitles,
  getTitleList,
  LIST_KINDS,
  LIST_LABELS,
  type DiscoverFilters,
  type ListKind,
  type ListMovie,
  type TitlePage,
} from "@/lib/tmdb";
import { getRegion } from "@/lib/locale";
import { readPreferences } from "@/lib/preferences";
import { formatDate } from "@/lib/dates";
import {
  GENRE_MAP,
  LANGUAGES,
  MEDIA_LABELS,
  MOVIE_GENRE_IDS,
  REGIONS,
  TV_GENRE_IDS,
  titleHref,
  titleKey,
  type MediaType,
} from "@/lib/constants";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import QuickAddButton from "@/components/discover/QuickAddButton";

export const metadata: Metadata = { title: "Discover" };

type SearchParams = Record<string, string | string[] | undefined>;
type States = Map<string, "watchlist" | "watched">;

const thisYear = new Date().getFullYear();

// Release-period choices, as year ranges.
const ERAS: { value: string; label: string; from?: number; to?: number }[] = [
  { value: "", label: "Any time" },
  { value: "year", label: `This year (${thisYear})`, from: thisYear, to: thisYear },
  { value: "recent", label: "Last 5 years", from: thisYear - 4, to: thisYear },
  { value: "2020s", label: "2020s", from: 2020, to: 2029 },
  { value: "2010s", label: "2010s", from: 2010, to: 2019 },
  { value: "2000s", label: "2000s", from: 2000, to: 2009 },
  { value: "1990s", label: "1990s", from: 1990, to: 1999 },
  { value: "1980s", label: "1980s", from: 1980, to: 1989 },
  { value: "1970s", label: "1970s", from: 1970, to: 1979 },
  { value: "classic", label: "Before 1970", to: 1969 },
];

const SORTS: { value: DiscoverFilters["sort"]; label: string }[] = [
  { value: "popularity.desc", label: "Most popular" },
  { value: "vote_average.desc", label: "Highest rated" },
  { value: "date.desc", label: "Newest first" },
  { value: "date.asc", label: "Oldest first" },
  { value: "revenue.desc", label: "Highest grossing (movies)" },
];

const RUNTIMES = [
  { value: "", label: "Any length" },
  { value: "short", label: "Under 90 min" },
  { value: "medium", label: "90 – 120 min" },
  { value: "long", label: "Over 2 hours" },
];

const RATINGS = [6, 7, 8];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function href(params: Record<string, string | number | null | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== "") qs.set(k, String(v));
  const s = qs.toString();
  return s ? `/discover?${s}` : "/discover";
}

function Card({ m, state, showDate }: { m: ListMovie; state: "watchlist" | "watched" | "none"; showDate?: boolean }) {
  return (
    <>
      <div className="rail-poster poster">
        <Link
          href={titleHref(m.mediaType, m.tmdbId)}
          className="rail-link"
          aria-label={`${m.title}${m.year ? ` (${m.year})` : ""}`}
        >
          <Poster src={m.posterUrl} title={m.title} sizes="(max-width: 768px) 45vw, 240px" />
        </Link>
        {m.voteAverage ? (
          <span className="poster-rating">
            <span aria-hidden="true">★</span> {m.voteAverage}
          </span>
        ) : null}
        <QuickAddButton movie={m} initialState={state} />
      </div>
      <span className="rail-title">{m.title}</span>
      <span className="rail-meta">
        {showDate && m.releaseDate
          ? formatDate(`${m.releaseDate}T12:00:00Z`, "UTC", { day: "numeric", month: "short" })
          : [m.year, m.genres[0]].filter(Boolean).join(" · ")}
      </span>
    </>
  );
}

function Rail({
  title,
  movies,
  states,
  seeAll,
  showDate = false,
}: {
  title: string;
  movies: ListMovie[];
  states: States;
  seeAll?: string;
  showDate?: boolean;
}) {
  if (movies.length === 0) return null;
  const id = `rail-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section-heading">
        <h2 id={id}>{title}</h2>
        {seeAll && (
          <Link href={seeAll} className="section-link">
            See all
          </Link>
        )}
      </div>
      <ul className="rail">
        {movies.map((m) => (
          <li key={m.tmdbId} className="rail-item">
            <Card m={m} state={states.get(titleKey(m.mediaType, m.tmdbId)) ?? "none"} showDate={showDate} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const session = await auth();
  const userId = session!.user!.id!;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { preferences: true } });
  const region = await getRegion(readPreferences(user?.preferences).region);
  const regionName = REGIONS.find((r) => r.code === region)?.name ?? region;

  const mediaType: MediaType = one(sp.type) === "tv" ? "tv" : "movie";
  const kinds = LIST_KINDS[mediaType];
  const list = kinds.includes(one(sp.list) as ListKind) ? (one(sp.list) as ListKind) : null;

  const genreIds = mediaType === "tv" ? TV_GENRE_IDS : MOVIE_GENRE_IDS;
  const genre = genreIds.includes(Number(one(sp.genre))) ? Number(one(sp.genre)) : 0;
  const language = LANGUAGES.some((l) => l.code === one(sp.lang)) ? one(sp.lang) : "";
  const era = ERAS.find((e) => e.value && e.value === one(sp.era));
  const minRating = RATINGS.includes(Number(one(sp.rating))) ? Number(one(sp.rating)) : 0;
  const runtime = (["short", "medium", "long"] as const).find((r) => r === one(sp.runtime));
  const sort = SORTS.find((s) => s.value === one(sp.sort))?.value ?? "popularity.desc";
  const page = Math.min(Math.max(parseInt(one(sp.page), 10) || 1, 1), 500);

  const filtering = !!(genre || language || era || minRating || runtime || one(sp.sort) || one(sp.filter));
  const browsing = filtering || list !== null;

  const keep = { type: mediaType, genre, lang: language, era: era?.value, rating: minRating, runtime, sort: one(sp.sort), filter: filtering ? 1 : null };

  let results: TitlePage | null = null;
  let rails: { kind: ListKind; items: ListMovie[] }[] = [];
  if (filtering) {
    results = await discoverTitles({
      mediaType,
      genre: genre || undefined,
      language: language || undefined,
      yearFrom: era?.from,
      yearTo: era?.to,
      minRating: minRating || undefined,
      runtime,
      sort,
      region,
      page,
    });
  } else if (list) {
    results = await getTitleList(list, mediaType, region, page);
  } else {
    const fetched = await Promise.all(kinds.map((k) => getTitleList(k, mediaType, region)));
    rails = kinds.map((kind, i) => ({ kind, items: fetched[i].results.slice(0, 20) }));
  }

  const shown = results ? results.results : rails.flatMap((r) => r.items);
  const mine = await prisma.watchLog.findMany({
    where: { userId, tmdbId: { in: shown.map((m) => m.tmdbId) }, mediaType },
    select: { tmdbId: true, mediaType: true, watchStatus: true },
  });
  const states: States = new Map();
  for (const l of mine) {
    if (l.tmdbId == null) continue;
    const key = titleKey(l.mediaType, l.tmdbId);
    if (l.watchStatus === "WATCHED") states.set(key, "watched");
    else if (!states.has(key)) states.set(key, "watchlist");
  }

  const trending = rails.find((r) => r.kind === "trending")?.items ?? [];
  const spotlight = trending.find((m) => m.backdropUrl && states.get(titleKey(m.mediaType, m.tmdbId)) !== "watched") ?? trending[0];
  const nothing = shown.length === 0;
  const sectionTitle = filtering ? "Matches" : list ? LIST_LABELS[list] : "";

  const labelFor = (kind: ListKind) =>
    kind === "now_playing" ? `In cinemas in ${regionName}` : kind === "upcoming" ? `Coming soon to ${regionName}` : LIST_LABELS[kind];

  return (
    <div className="discover">
      {spotlight && !browsing && (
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
              <Link href={titleHref(spotlight.mediaType, spotlight.tmdbId)} className="btn btn-primary">
                <Icon name="play" size={18} />
                Details &amp; trailer
              </Link>
            </div>
          </div>
        </section>
      )}

      {browsing && (
        <header className="page-header">
          <p className="eyebrow">Discover</p>
          <h1>{MEDIA_LABELS[mediaType].plural}</h1>
        </header>
      )}

      <nav className="chip-row discover-tabs" aria-label="Browse">
        {(["movie", "tv"] as const).map((t) => (
          <Link
            key={t}
            href={href({ type: t })}
            className={`chip ${t === mediaType ? "is-active" : ""}`}
            aria-current={t === mediaType && !list && !filtering ? "page" : undefined}
          >
            {MEDIA_LABELS[t].plural}
          </Link>
        ))}
        <span className="discover-tabs-sep" aria-hidden="true" />
        {kinds.map((k) => (
          <Link key={k} href={href({ type: mediaType, list: k })} className={`chip ${list === k && !filtering ? "is-active" : ""}`}>
            {k === "now_playing" ? "In cinemas" : LIST_LABELS[k]}
          </Link>
        ))}
      </nav>

      <form method="get" action="/discover" className="filter-panel discover-filters" aria-label="Filter titles">
        <input type="hidden" name="type" value={mediaType} />
        <input type="hidden" name="filter" value="1" />
        <div className="filter-group">
          <label htmlFor="d-genre">Genre</label>
          <select id="d-genre" name="genre" className="form-select" defaultValue={genre || ""}>
            <option value="">Any genre</option>
            {genreIds.map((id) => (
              <option key={id} value={id}>
                {GENRE_MAP[id]}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="d-lang">Language</label>
          <select id="d-lang" name="lang" className="form-select" defaultValue={language}>
            <option value="">Any language</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="d-era">Released</label>
          <select id="d-era" name="era" className="form-select" defaultValue={era?.value ?? ""}>
            {ERAS.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="d-rating">Rating</label>
          <select id="d-rating" name="rating" className="form-select" defaultValue={minRating || ""}>
            <option value="">Any rating</option>
            {RATINGS.map((r) => (
              <option key={r} value={r}>
                {r}+ on TMDb
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="d-runtime">{mediaType === "tv" ? "Episode length" : "Length"}</label>
          <select id="d-runtime" name="runtime" className="form-select" defaultValue={runtime ?? ""}>
            {RUNTIMES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="d-sort">Sort by</label>
          <select id="d-sort" name="sort" className="form-select" defaultValue={sort}>
            {SORTS.filter((s) => mediaType === "movie" || s.value !== "revenue.desc").map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group filter-actions">
          <button type="submit" className="btn btn-primary">
            <Icon name="filter" size={16} />
            Apply filters
          </button>
          {filtering && (
            <Link href={href({ type: mediaType })} className="btn btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>

      {nothing ? (
        <div className="empty-state">
          <Icon name="compass" size={32} />
          <p>
            {browsing
              ? "Nothing matches those filters. Try loosening one."
              : "Couldn't reach the film database right now. Try again in a moment."}
          </p>
        </div>
      ) : results ? (
        <section className="section" aria-labelledby="results-heading">
          <div className="section-heading">
            <h2 id="results-heading">{sectionTitle}</h2>
            <span className="section-count">Page {results.page} of {results.totalPages}</span>
          </div>
          <ul className="title-grid">
            {results.results.map((m) => (
              <li key={m.tmdbId} className="rail-item">
                <Card m={m} state={states.get(titleKey(m.mediaType, m.tmdbId)) ?? "none"} showDate={list === "upcoming"} />
              </li>
            ))}
          </ul>
          <nav className="pager" aria-label="Pages">
            {results.page > 1 ? (
              <Link className="btn btn-secondary" href={href({ ...keep, list, page: results.page - 1 })}>
                Previous
              </Link>
            ) : (
              <span />
            )}
            {results.page < results.totalPages && (
              <Link className="btn btn-secondary" href={href({ ...keep, list, page: results.page + 1 })}>
                Next page
              </Link>
            )}
          </nav>
        </section>
      ) : (
        rails.map(({ kind, items }) => (
          <Rail
            key={kind}
            title={labelFor(kind)}
            movies={items}
            states={states}
            seeAll={href({ type: mediaType, list: kind })}
            showDate={kind === "upcoming"}
          />
        ))
      )}

      <p className="attribution">
        Film and series data from TMDb, in every language it covers. Region: {regionName} ·{" "}
        <Link href="/profile#region">change</Link>
      </p>
    </div>
  );
}
