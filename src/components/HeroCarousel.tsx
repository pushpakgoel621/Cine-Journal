"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import Icon from "@/components/Icon";

export interface HeroSlide {
  key: string;
  title: string;
  href: string;
  backdropUrl: string | null;
  posterUrl?: string | null;
  /** Small line above the title, e.g. "Trending this week". */
  eyebrow?: string;
  meta?: string;
  overview?: string;
  ctaLabel?: string;
}

const INTERVAL = 6500;

/** Index state plus autoplay that pauses on hover/focus, when the tab is hidden, or with reduced motion. */
function useCarousel(count: number, interval: number) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const vis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const playing = count > 1 && !hover && !userPaused && !hidden && !reduced;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), interval);
    return () => window.clearInterval(id);
  }, [playing, count, interval, index]);

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);
  return { index, go, hover: setHover, userPaused, togglePause: () => setUserPaused((p) => !p), reduced };
}

function Backdrops({ slides, index }: { slides: HeroSlide[]; index: number }) {
  return (
    <div className="hc-bg" aria-hidden="true">
      {slides.map((s, i) => (
        <div key={s.key} className={`hc-bg-slide ${i === index ? "is-active" : ""}`}>
          {s.backdropUrl && (
            <Image
              src={s.backdropUrl}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              className="hc-backdrop"
              loading={i === 0 ? undefined : "lazy"}
            />
          )}
          {s.posterUrl && <Image src={s.posterUrl} alt="" fill sizes="100vw" className="hc-poster-art" loading="lazy" />}
        </div>
      ))}
    </div>
  );
}

function Controls({
  count,
  index,
  go,
  paused,
  onTogglePause,
  label,
}: {
  count: number;
  index: number;
  go: (i: number) => void;
  paused: boolean;
  onTogglePause: () => void;
  label: string;
}) {
  if (count < 2) return null;
  return (
    <div className="hc-controls">
      <button type="button" className="hc-btn" onClick={() => go(index - 1)} aria-label={`Previous ${label}`}>
        <Icon name="chevronLeft" size={18} />
      </button>
      <div className="hc-dots" role="group" aria-label={`Choose ${label}`}>
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`hc-dot ${i === index ? "is-active" : ""}`}
            onClick={() => go(i)}
            aria-label={`${label} ${i + 1} of ${count}`}
            aria-current={i === index}
          />
        ))}
      </div>
      <button type="button" className="hc-btn" onClick={() => go(index + 1)} aria-label={`Next ${label}`}>
        <Icon name="chevronRight" size={18} />
      </button>
      <button
        type="button"
        className="hc-btn hc-pause"
        onClick={onTogglePause}
        aria-pressed={paused}
        aria-label={paused ? "Resume automatic slides" : "Pause automatic slides"}
      >
        <Icon name={paused ? "play" : "pause"} size={16} />
      </button>
    </div>
  );
}

function useSwipe(go: (delta: number) => void) {
  const start = useRef<number | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      start.current = e.touches[0].clientX;
    },
    onTouchEnd: (e: TouchEvent) => {
      if (start.current == null) return;
      const dx = e.changedTouches[0].clientX - start.current;
      start.current = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    },
  };
}

/**
 * A full-width hero whose slides (backdrop plus title, blurb and button)
 * advance on their own. Used on Discover.
 */
export default function HeroCarousel({
  slides,
  label = "slide",
  className = "",
  titleAsH1 = false,
  interval = INTERVAL,
}: {
  slides: HeroSlide[];
  label?: string;
  className?: string;
  titleAsH1?: boolean;
  interval?: number;
}) {
  const c = useCarousel(slides.length, interval);
  const swipe = useSwipe((d) => c.go(c.index + d));
  if (slides.length === 0) return null;
  const Title = titleAsH1 ? "h1" : "h2";

  return (
    <section
      className={`hero-carousel ${className}`}
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onMouseEnter={() => c.hover(true)}
      onMouseLeave={() => c.hover(false)}
      onFocus={() => c.hover(true)}
      onBlur={() => c.hover(false)}
      {...swipe}
    >
      <Backdrops slides={slides} index={c.index} />
      <div className="hc-stage">
        {slides.map((s, i) => (
          <article
            key={s.key}
            className={`hc-slide ${i === c.index ? "is-active" : ""}`}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={i === c.index ? undefined : true}
            inert={i === c.index ? undefined : true}
          >
            <div className="hc-copy">
              {s.eyebrow && (
                <p className="eyebrow eyebrow-cyan">
                  <Icon name="sparkle" size={14} /> {s.eyebrow}
                </p>
              )}
              <Title className="hc-title">{s.title}</Title>
              {s.meta && <p className="hc-meta">{s.meta}</p>}
              {s.overview && <p className="hc-overview">{s.overview}</p>}
              <div className="hero-actions">
                <Link href={s.href} className="btn btn-primary">
                  <Icon name="play" size={18} />
                  {s.ctaLabel ?? "Details & trailer"}
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Controls
        count={slides.length}
        index={c.index}
        go={c.go}
        paused={c.userPaused}
        onTogglePause={c.togglePause}
        label={label}
      />
      <div className="visually-hidden" aria-live="polite">
        {slides[c.index].title}
      </div>
    </section>
  );
}

/**
 * Backdrops that rotate behind an existing hero, with a small "now showing"
 * caption. The hero's own copy stays put. Used on the dashboard and the
 * signed-out landing page.
 */
export function RotatingBackdrop({
  slides,
  caption = "Now showing",
  captionPosition = "bottom",
  interval = INTERVAL,
}: {
  slides: HeroSlide[];
  caption?: string;
  captionPosition?: "top" | "bottom";
  interval?: number;
}) {
  const c = useCarousel(slides.length, interval);
  const swipe = useSwipe((d) => c.go(c.index + d));
  if (slides.length === 0) return null;
  const current = slides[c.index];

  return (
    <>
      <div
        className="hc-ambient"
        onMouseEnter={() => c.hover(true)}
        onMouseLeave={() => c.hover(false)}
        {...swipe}
      >
        <Backdrops slides={slides} index={c.index} />
      </div>
      <div className={`hc-caption hc-caption-${captionPosition}`} onMouseEnter={() => c.hover(true)} onMouseLeave={() => c.hover(false)}>
        <span className="hc-caption-label">{caption}</span>
        <Link href={current.href} className="hc-caption-title" tabIndex={0}>
          {current.title}
          {current.meta ? <span className="hc-caption-meta"> · {current.meta}</span> : null}
        </Link>
        <Controls
          count={slides.length}
          index={c.index}
          go={c.go}
          paused={c.userPaused}
          onTogglePause={c.togglePause}
          label="backdrop"
        />
      </div>
    </>
  );
}
