"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { useEntryDialog } from "@/components/logging/EntryDialogProvider";
import { toFormData, type WatchLogDTO, titleHref } from "@/lib/constants";

export function LogFilmButton({
  label = "Log a film",
  className = "btn btn-primary",
}: {
  label?: string;
  className?: string;
}) {
  const { openEntryDialog } = useEntryDialog();
  return (
    <button type="button" className={className} onClick={() => openEntryDialog()}>
      <Icon name="plus" size={18} />
      <span>{label}</span>
    </button>
  );
}

/** Opens the log dialog for a watchlist film, already marked as watched. */
export function MarkSeenButton({
  log,
  className = "btn btn-primary",
  label = "Mark as seen",
}: {
  log: WatchLogDTO;
  className?: string;
  label?: string;
}) {
  const { openEntryDialog } = useEntryDialog();
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        openEntryDialog({
          title: `Log “${log.title}”`,
          initialData: { ...toFormData(log), watchStatus: "WATCHED", watchedAt: null },
        })
      }
    >
      <Icon name="check" size={18} />
      <span>{label}</span>
      <span className="visually-hidden">: {log.title}</span>
    </button>
  );
}

export interface PickCandidate {
  log: WatchLogDTO;
  year: number | null;
  runtime: number | null;
  backdropUrl: string | null;
  overview: string | null;
  stream: { name: string; logoUrl: string | null }[];
}

function formatRuntime(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/** One film from the watchlist, with a shuffle button for when it doesn't appeal. */
export function TonightsPick({ candidates, seed }: { candidates: PickCandidate[]; seed: number }) {
  const [index, setIndex] = useState(seed % candidates.length);
  const pick = candidates[index];

  const shuffle = () => {
    if (candidates.length < 2) return;
    let next = index;
    while (next === index) next = Math.floor(Math.random() * candidates.length);
    setIndex(next);
  };

  return (
    <article className="pick-card" aria-live="polite">
      {pick.backdropUrl && (
        <Image src={pick.backdropUrl} alt="" fill sizes="(max-width: 900px) 100vw, 480px" className="pick-backdrop" />
      )}
      <div className="pick-body">
        <p className="eyebrow eyebrow-cyan">
          <Icon name="sparkle" size={14} /> Tonight&apos;s pick
        </p>
        <div className="pick-main">
          <div className="pick-poster poster">
            <Poster src={pick.log.posterUrl} title={pick.log.title} sizes="96px" />
          </div>
          <div className="pick-info">
            <h3 className="pick-title">{pick.log.title}</h3>
            <p className="pick-meta">
              {[pick.year, pick.runtime ? formatRuntime(pick.runtime) : null, pick.log.genres.slice(0, 2).join(" · ")]
                .filter(Boolean)
                .join("  ·  ")}
            </p>
            {pick.stream.length > 0 && (
              <p className="pick-stream">
                <span>Streaming on</span>
                {pick.stream.slice(0, 3).map((p) =>
                  p.logoUrl ? (
                    <Image key={p.name} src={p.logoUrl} alt={p.name} title={p.name} width={24} height={24} className="provider-logo" />
                  ) : (
                    <span key={p.name} className="provider-name">{p.name}</span>
                  )
                )}
              </p>
            )}
          </div>
        </div>
        <div className="pick-actions">
          <MarkSeenButton log={pick.log} label="Watched it" />
          {pick.log.tmdbId != null && (
            <Link href={titleHref(pick.log.mediaType, pick.log.tmdbId)} className="btn btn-secondary">
              Details
            </Link>
          )}
          {candidates.length > 1 && (
            <button type="button" className="btn btn-ghost" onClick={shuffle}>
              <Icon name="shuffle" size={18} />
              Shuffle
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Fills in film details (backdrops, runtimes, cast) for entries logged before
 * they were cached, a few at a time, then refreshes the page.
 */
export function FilmBackfill() {
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let fetchedAny = false;
      for (let i = 0; i < 50 && !cancelled; i++) {
        const res = await fetch("/api/films/backfill", { method: "POST" }).catch(() => null);
        if (!res?.ok) break;
        const { fetched, remaining } = await res.json();
        if (fetched > 0) fetchedAny = true;
        if (!remaining) break;
      }
      if (fetchedAny && !cancelled) router.refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);
  return null;
}
