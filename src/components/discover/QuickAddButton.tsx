"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import type { ListMovie } from "@/lib/tmdb";

/** One-tap add to watchlist from a Discover rail. */
export default function QuickAddButton({
  movie,
  initialState,
}: {
  movie: ListMovie;
  initialState: "none" | "watchlist" | "watched";
}) {
  const { addToast } = useToast();
  const [state, setState] = useState(initialState);
  const [busy, setBusy] = useState(false);

  if (state === "watched") {
    return (
      <span className="quick-add is-done" title="You've seen this">
        <Icon name="check" size={16} />
        <span className="visually-hidden">You&apos;ve seen {movie.title}</span>
      </span>
    );
  }

  const add = async () => {
    if (state === "watchlist" || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/watchlogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tmdbId: movie.tmdbId,
          mediaType: movie.mediaType,
          title: movie.title,
          posterUrl: movie.posterUrl?.replace("/w342/", "/w500/") ?? null,
          genres: movie.genres,
          watchStatus: "TO_WATCH",
        }),
      });
      if (!res.ok && res.status !== 409) throw new Error();
      setState("watchlist");
      addToast(`“${movie.title}” added to your watchlist`, "success");
    } catch {
      addToast("Couldn't add it to your watchlist", "error");
    } finally {
      setBusy(false);
    }
  };

  const onList = state === "watchlist";
  return (
    <button
      type="button"
      className={`quick-add ${onList ? "is-done" : ""}`}
      onClick={add}
      disabled={busy}
      aria-pressed={onList}
      title={onList ? "On your watchlist" : "Add to watchlist"}
    >
      <Icon name={onList ? "bookmark" : "plus"} size={16} />
      <span className="visually-hidden">
        {onList ? `${movie.title} is on your watchlist` : `Add ${movie.title} to your watchlist`}
      </span>
    </button>
  );
}
