import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Icon, { type IconName } from "@/components/Icon";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "quill",
    title: "A diary, not a database",
    text: "Write down how a film made you feel, where you saw it and what stayed with you.",
  },
  {
    icon: "sparkle",
    title: "Your Hall of Fame",
    text: "The films you love most, kept together on one shelf to return to.",
  },
  {
    icon: "list",
    title: "Lists of your own",
    text: "Gather double bills, rainy-day favourites or films to share with friends.",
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
        <p className="eyebrow">Est. for film lovers</p>
        <h1 className="landing-title">CineJournal</h1>
        <p className="landing-tagline">
          A personal film diary. Keep every film you watch, how it made you feel, and the ones you mean to see.
        </p>
        <div className="landing-actions">
          <Link href="/signup" className="btn btn-primary btn-lg">
            Start your diary
          </Link>
          <Link href="/login" className="btn btn-secondary btn-lg">
            Sign in
          </Link>
        </div>
      </section>

      <ul className="landing-features">
        {FEATURES.map((f) => (
          <li key={f.title} className="landing-feature">
            <Icon name={f.icon} size={28} />
            <h2>{f.title}</h2>
            <p>{f.text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
