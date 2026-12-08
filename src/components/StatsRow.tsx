import type { UserStats } from "@/lib/stats";

export default function StatsRow({ stats, showMonth = true }: { stats: UserStats; showMonth?: boolean }) {
  const items = [
    { label: "Films seen", value: String(stats.totalWatched) },
    { label: "Average rating", value: stats.avgRating ?? "—" },
    { label: "Favourite genre", value: stats.topGenre ?? "—", wide: true },
    ...(showMonth ? [{ label: "This month", value: String(stats.thisMonth) }] : []),
  ];

  return (
    <dl className="stats">
      {items.map((item) => (
        <div key={item.label} className="stat">
          <dt className="stat-label">{item.label}</dt>
          <dd className={`stat-value ${item.wide ? "stat-value-word" : ""}`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
