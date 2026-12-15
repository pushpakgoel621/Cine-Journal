"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import { useEntryDialog } from "@/components/logging/EntryDialogProvider";
import { toFormData, type MediaType, type WatchLogDTO, type WatchLogFormData } from "@/lib/constants";

export interface FilmSummary {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterUrl: string | null;
  genres: string[];
}

function newEntry(film: FilmSummary, watchStatus: "WATCHED" | "TO_WATCH", rewatch = false): WatchLogFormData {
  return {
    tmdbId: film.tmdbId,
    mediaType: film.mediaType,
    title: film.title,
    posterUrl: film.posterUrl,
    genres: film.genres,
    rating: null,
    emotions: [],
    platform: null,
    reviewText: null,
    watchStatus,
    rewatch,
  };
}

/** Log, watchlist and trailer buttons for a film page. */
export default function FilmActions({
  film,
  trailerKey,
  watchlistEntry,
  hasWatched,
}: {
  film: FilmSummary;
  trailerKey: string | null;
  watchlistEntry: WatchLogDTO | null;
  hasWatched: boolean;
}) {
  const router = useRouter();
  const { addToast } = useToast();
  const { openEntryDialog } = useEntryDialog();
  const [showTrailer, setShowTrailer] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const logIt = () => {
    if (watchlistEntry) {
      // Logging a watchlist film moves it off the watchlist.
      openEntryDialog({
        title: `Log “${film.title}”`,
        initialData: { ...toFormData(watchlistEntry), watchStatus: "WATCHED", watchedAt: null },
      });
    } else {
      openEntryDialog({
        title: hasWatched ? `Log a rewatch of “${film.title}”` : `Log “${film.title}”`,
        initialData: newEntry(film, "WATCHED", hasWatched),
      });
    }
  };

  const addToWatchlist = async () => {
    setIsAdding(true);
    try {
      const res = await fetch("/api/watchlogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newEntry(film, "TO_WATCH"), rewatch: false }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok && res.status !== 409) throw new Error(data?.error);
      addToast(res.status === 409 ? "Already on your watchlist" : `“${film.title}” added to your watchlist`, "success");
      router.refresh();
    } catch {
      addToast("Couldn't add it to your watchlist", "error");
    } finally {
      setIsAdding(false);
    }
  };

  const removeFromWatchlist = async () => {
    if (!watchlistEntry) return;
    setIsAdding(true);
    try {
      const res = await fetch(`/api/watchlogs/${watchlistEntry.id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error();
      addToast(`Removed from your watchlist`, "info");
      router.refresh();
    } catch {
      addToast("Couldn't update your watchlist", "error");
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="film-actions">
      <button type="button" className="btn btn-primary btn-lg" onClick={logIt}>
        <Icon name={hasWatched ? "flip" : "check"} size={20} />
        {hasWatched ? "Log a rewatch" : "Log it"}
      </button>
      {watchlistEntry ? (
        <button type="button" className="btn btn-secondary btn-lg is-active" onClick={removeFromWatchlist} disabled={isAdding} aria-pressed="true" title="Remove from watchlist">
          <Icon name="bookmark" size={20} />
          On your watchlist
        </button>
      ) : (
        <button type="button" className="btn btn-secondary btn-lg" onClick={addToWatchlist} disabled={isAdding} aria-pressed="false">
          <Icon name="bookmark" size={20} />
          {isAdding ? "Adding…" : "Watchlist"}
        </button>
      )}
      {trailerKey && (
        <button type="button" className="btn btn-ghost btn-lg" onClick={() => setShowTrailer(true)}>
          <Icon name="play" size={20} />
          Trailer
        </button>
      )}

      {showTrailer && trailerKey && (
        <Modal title={`${film.title} — trailer`} onClose={() => setShowTrailer(false)} size="lg">
          <div className="trailer-frame">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailerKey)}?autoplay=1&rel=0`}
              title={`${film.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
