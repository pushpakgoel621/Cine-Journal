import type { UserStats } from "@/lib/stats";

/** Stats as a row of ticket stubs. The public profile leaves out the personal ones. */
export default function StatsRow({ stats, variant = "full" }: { stats: UserStats; variant?: "full" | "public" }) {
  const items = [
    { label: "Films seen", value: stats.totalWatched.toLocaleString("en"), tone: "coral" },
    { label: "Hours watched", value: stats.hoursWatched.toLocaleString("en"), tone: "cyan" },
    { label: "Average rating", value: stats.avgRating ?? "—", tone: "gold", suffix: stats.avgRating ? "★" : "" },
    ...(variant === "full"
      ? [
          { label: "This month", value: String(stats.thisMonth), tone: "violet" },
          { label: "Week streak", value: String(stats.weekStreak), tone: "coral" },
        ]
      : []),
    { label: "Top genre", value: stats.topGenre ?? "—", tone: "cyan", word: true },
  ];

  return (
    <dl className="stats">
      {items.map((item) => (
        <div key={item.label} className={`stat stat-${item.tone}`}>
          <dt className="stat-label">{item.label}</dt>
          <dd className={`stat-value ${item.word ? "stat-value-word" : ""}`}>
            {item.value}
            {item.suffix && <span className="stat-suffix" aria-hidden="true">{item.suffix}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
