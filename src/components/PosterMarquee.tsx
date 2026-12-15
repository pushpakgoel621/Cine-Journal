import Link from "next/link";
import Poster from "@/components/Poster";

export interface MarqueeItem {
  key: string;
  href: string;
  title: string;
  posterUrl: string | null;
  /** Small line under the poster, e.g. "2024 · ★ 8.1". */
  meta?: string;
}

/**
 * A continuously scrolling row of posters. Pure CSS: the list is rendered
 * twice and the track slides by exactly one copy, so the loop never jumps.
 * It pauses on hover/focus, and with reduced motion it becomes a normal
 * horizontally scrollable row.
 */
export default function PosterMarquee({
  items,
  label,
  reverse = false,
  seconds,
  size = "md",
}: {
  items: MarqueeItem[];
  label: string;
  reverse?: boolean;
  /** Seconds for one full loop; defaults to a steady pace based on item count. */
  seconds?: number;
  size?: "md" | "lg";
}) {
  if (items.length === 0) return null;
  const duration = seconds ?? Math.max(30, items.length * 3.2);

  const group = (hidden: boolean) => (
    <ul className="marquee-group" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li key={item.key} className="marquee-item">
          <Link href={item.href} className="marquee-link" tabIndex={hidden ? -1 : undefined}>
            <span className="marquee-poster poster">
              <Poster src={item.posterUrl} title={item.title} sizes="200px" />
            </span>
            <span className="marquee-title">{item.title}</span>
            {item.meta && <span className="marquee-meta">{item.meta}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`marquee marquee-${size}`} role="region" aria-label={label}>
      <div
        className={`marquee-track ${reverse ? "is-reverse" : ""}`}
        style={{ "--marquee-seconds": `${duration}s` } as React.CSSProperties}
      >
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}
