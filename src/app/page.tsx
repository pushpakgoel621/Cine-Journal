import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Icon, { type IconName } from "@/components/Icon";
import { RotatingBackdrop, type HeroSlide } from "@/components/HeroCarousel";
import PosterMarquee, { type MarqueeItem } from "@/components/PosterMarquee";
import { getTitleList, type ListMovie, type TitlePage } from "@/lib/tmdb";
import { getRegion } from "@/lib/locale";
import { titleKey } from "@/lib/constants";

const FEATURES: { icon: IconName; title: string; text: string; tone: string }[] = [
  {
    icon: "check",
    title: "Log every film and series",
    text: "Rate it, tag how it made you feel, note where you watched it, and track rewatches.",
    tone: "coral",
  },
  {
    icon: "bookmark",
    title: "A watchlist that helps",
    text: "See where each title is streaming, get a pick for tonight, and know when new releases land.",
    tone: "cyan",
  },
  {
    icon: "compass",
    title: "Discover what's on",
    text: "Trending films and series in every language, what's in cinemas near you and what's coming soon.",
    tone: "violet",
  },
  {
    icon: "sparkle",
    title: "Your year in review",
    text: "Hours watched, top genres, your best of the year and a share card to post.",
    tone: "gold",
  },
];

const toItem = (m: ListMovie): MarqueeItem => ({
  key: titleKey(m.mediaType, m.tmdbId),
  href: "/signup",
  title: m.title,
  posterUrl: m.posterUrl,
  meta: [m.year, m.voteAverage ? `★ ${m.voteAverage}` : null].filter(Boolean).join(" · "),
});

const emptyPage: TitlePage = { results: [], page: 1, totalPages: 1 };
const safe = (p: Promise<TitlePage>) => p.catch(() => emptyPage);
const withPoster = (l: TitlePage) => l.results.filter((m) => m.posterUrl);

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  // What guests see is the same TMDb data as the Discover page.
  const region = await getRegion();
  const [trendingMovies, trendingSeries, inCinemas, topRated, airing, upcoming] = await Promise.all([
    safe(getTitleList("trending", "movie", region)),
    safe(getTitleList("trending", "tv", region)),
    safe(getTitleList("now_playing", "movie", region)),
    safe(getTitleList("top_rated", "movie", region)),
    safe(getTitleList("on_the_air", "tv", region)),
    safe(getTitleList("upcoming", "movie", region)),
  ]);

  const spotlight = trendingMovies.results.find((m) => m.backdropUrl && m.overview);
  const heroSlides: HeroSlide[] = trendingMovies.results
    .filter((m) => m.backdropUrl)
    .slice(0, 7)
    .map((m) => ({
      key: titleKey(m.mediaType, m.tmdbId),
      title: m.title,
      href: "/signup",
      backdropUrl: m.backdropUrl,
      posterUrl: m.posterUrl?.replace("/w342/", "/w780/") ?? null,
      meta: [m.year, m.voteAverage ? `★ ${m.voteAverage}` : null].filter(Boolean).join(" · "),
    }));

  const rails = [
    { title: "In cinemas now", blurb: "What's playing near you this week.", items: withPoster(inCinemas), reverse: false },
    { title: "Series everyone's watching", blurb: "Shows from every country and language.", items: withPoster(airing), reverse: true },
    { title: "Coming soon", blurb: "Add a release to your watchlist and get a countdown.", items: withPoster(upcoming), reverse: false },
    { title: "All-time greats", blurb: "The highest-rated films on TMDb.", items: withPoster(topRated), reverse: true },
  ].filter((r) => r.items.length > 0);

  return (
    <main id="main" className="landing">
      <section className="landing-stage">
        <RotatingBackdrop slides={heroSlides} caption="Trending now" captionPosition="top" />
        <div className="landing-hero">
          <p className="eyebrow eyebrow-cyan">Now showing</p>
          <h1 className="landing-title">
            Cine<span className="gradient-text">Journal</span>
          </h1>
          <p className="landing-tagline">
            Log the films and series you watch, build watchlists, find where to stream them, and relive your year in
            cinema.
          </p>
          <div className="landing-actions">
            <Link href="/signup" className="btn btn-primary btn-lg">
              Get started — it&apos;s free
            </Link>
            <Link href="/login" className="btn btn-secondary btn-lg">
              Sign in
            </Link>
          </div>
          <p className="landing-proof">
            <span>
              <strong>Movies &amp; series</strong> in every language
            </span>
            <span>
              <strong>Streaming info</strong> for your country
            </span>
            <span>
              <strong>Year in review</strong> you can share
            </span>
          </p>
        </div>

        <div className="landing-rows">
          <PosterMarquee items={withPoster(trendingMovies).map(toItem)} label="Trending movies" size="lg" />
          <PosterMarquee items={withPoster(trendingSeries).map(toItem)} label="Trending series" size="lg" reverse />
        </div>
      </section>

      {spotlight && (
        <section className="landing-section" aria-label="Featured this week">
          <div className="landing-spotlight">
            {spotlight.backdropUrl && (
              <Image
                src={spotlight.backdropUrl}
                alt=""
                fill
                sizes="(max-width: 1240px) 100vw, 1240px"
                className="landing-spotlight-img"
              />
            )}
            <div className="landing-spotlight-copy">
              <p className="eyebrow eyebrow-cyan">
                <Icon name="sparkle" size={14} /> Trending this week
              </p>
              <h3>{spotlight.title}</h3>
              <p>
                {[spotlight.year, spotlight.genres.slice(0, 3).join(" · "), spotlight.voteAverage ? `★ ${spotlight.voteAverage}` : null]
                  .filter(Boolean)
                  .join("  ·  ")}
              </p>
              <p>{spotlight.overview}</p>
              <div className="landing-actions" style={{ justifyContent: "flex-start", marginTop: 4 }}>
                <Link href="/signup" className="btn btn-primary">
                  Add to my watchlist
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {rails.map((r) => (
        <section key={r.title} className="landing-section" aria-label={r.title}>
          <div className="landing-section-head">
            <h2>{r.title}</h2>
            <p>{r.blurb}</p>
          </div>
          <PosterMarquee items={r.items.map(toItem)} label={r.title} reverse={r.reverse} />
        </section>
      ))}

      <section className="landing-section" aria-label="Features">
        <div className="landing-section-head">
          <h2>Everything in one screening room</h2>
        </div>
      </section>
      <ul className="landing-features">
        {FEATURES.map((f) => (
          <li key={f.title} className={`landing-feature stat-${f.tone}`}>
            <Icon name={f.icon} size={28} />
            <h2>{f.title}</h2>
            <p>{f.text}</p>
          </li>
        ))}
      </ul>

      <section className="landing-cta" aria-label="Sign up">
        <h2>
          Your next favourite is <span className="gradient-text">on the list</span>
        </h2>
        <p>Start free. Log what you&apos;ve watched, save what you want to, and let CineJournal do the counting.</p>
        <div className="landing-actions">
          <Link href="/signup" className="btn btn-primary btn-lg">
            Create your free account
          </Link>
          <Link href="/login" className="btn btn-secondary btn-lg">
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
