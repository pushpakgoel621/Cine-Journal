import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Icon, { type IconName } from "@/components/Icon";

const FEATURES: { icon: IconName; title: string; text: string; tone: string }[] = [
  {
    icon: "check",
    title: "Log every film",
    text: "Rate it, tag how it made you feel, note where you watched it, and track rewatches.",
    tone: "coral",
  },
  {
    icon: "bookmark",
    title: "A watchlist that helps",
    text: "See where each film is streaming, get a pick for tonight, and know when new releases land.",
    tone: "cyan",
  },
  {
    icon: "compass",
    title: "Discover what's on",
    text: "Trending films, what's in cinemas near you and what's coming soon, one tap from your list.",
    tone: "violet",
  },
  {
    icon: "sparkle",
    title: "Your year in review",
    text: "Hours watched, top genres, your best of the year and a share card to post.",
    tone: "gold",
  },
];

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main id="main" className="landing">
      <section className="landing-hero">
        <p className="eyebrow eyebrow-cyan">Now showing</p>
        <h1 className="landing-title">
          Cine<span className="gradient-text">Journal</span>
        </h1>
        <p className="landing-tagline">
          Log the films you watch, build watchlists, find where to stream them, and relive your year in cinema.
        </p>
        <div className="landing-actions">
          <Link href="/signup" className="btn btn-primary btn-lg">
            Get started — it&apos;s free
          </Link>
          <Link href="/login" className="btn btn-secondary btn-lg">
            Sign in
          </Link>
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
    </main>
  );
}
