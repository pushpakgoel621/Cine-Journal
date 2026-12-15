"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import MovieSearch from "@/components/logging/MovieSearch";
import { useToast } from "@/components/Toast";
import type { WatchLogDTO } from "@/lib/constants";
import type { TMDbSearchResult } from "@/lib/tmdb";

/** Pick films for a list: from your library, or any film (which also goes on your watchlist). */
export default function AddFilmsDialog({
  collectionId,
  inList,
  onAdded,
  onClose,
}: {
  collectionId: string;
  /** Ids of the entries already in the list. */
  inList: Set<string>;
  onAdded: (watchLogId: string) => void;
  onClose: () => void;
}) {
  const { addToast } = useToast();
  const [query, setQuery] = useState("");
  const [logs, setLogs] = useState<WatchLogDTO[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ limit: "50" });
      if (query.trim()) params.set("q", query.trim());
      fetch(`/api/watchlogs?${params}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error())))
        .then((result) => setLogs(result.data))
        .catch((error) => {
          if (error.name !== "AbortError") setLogs([]);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const addEntry = async (watchLogId: string, title: string) => {
    const res = await fetch(`/api/collections/${collectionId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ watchLogId }),
    });
    if (res.status === 409) {
      addToast(`“${title}” is already in this list`, "info");
    } else if (!res.ok) {
      throw new Error();
    } else {
      addToast(`Added “${title}”`, "success");
    }
    onAdded(watchLogId);
  };

  const run = async (key: string, title: string, action: () => Promise<void>) => {
    setBusy(key);
    try {
      await action();
    } catch {
      addToast(`Couldn't add “${title}”`, "error");
    } finally {
      setBusy(null);
    }
  };

  // A film from search: reuse your entry for it if there is one, else put it on the watchlist.
  const addFromSearch = (movie: TMDbSearchResult) =>
    run(`tmdb-${movie.id}`, movie.title, async () => {
      const found = await fetch(`/api/watchlogs?tmdbId=${movie.id}&mediaType=${movie.mediaType}&limit=1`);
      if (!found.ok) throw new Error();
      let entry: WatchLogDTO | undefined = (await found.json()).data[0];
      if (!entry) {
        const created = await fetch("/api/watchlogs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tmdbId: movie.id,
            mediaType: movie.mediaType,
            title: movie.title,
            posterUrl: movie.posterUrl,
            genres: movie.genres,
            watchStatus: "TO_WATCH",
          }),
        });
        if (!created.ok) throw new Error();
        entry = (await created.json()) as WatchLogDTO;
      }
      await addEntry(entry.id, movie.title);
    });

  return (
    <Modal title="Add films" onClose={onClose} size="md">
      <div className="add-films">
        <div>
          <MovieSearch onSelect={addFromSearch} label="Search any film or series" noResultsHint="No matches." />
          <p className="form-hint">A film you haven&apos;t logged is also added to your watchlist.</p>
        </div>

        <div className="form-field">
          <label htmlFor="add-films-library" className="form-label">
            Or pick from your library
          </label>
          <input
            id="add-films-library"
            type="search"
            className="form-input"
            placeholder="Filter your films…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {logs === null ? (
          <p className="form-hint">Loading…</p>
        ) : logs.length === 0 ? (
          <p className="form-hint">{query ? "None of your films match." : "Your library is empty."}</p>
        ) : (
          <ul className="add-films-list">
            {logs.map((log) => {
              const added = inList.has(log.id);
              return (
                <li key={log.id}>
                  <span className="add-films-thumb poster">
                    <Poster src={log.posterUrl} title={log.title} sizes="40px" />
                  </span>
                  <span className="add-films-title">{log.title}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={added || busy !== null}
                    onClick={() => run(log.id, log.title, () => addEntry(log.id, log.title))}
                    aria-label={added ? `${log.title} is in this list` : `Add ${log.title}`}
                  >
                    <Icon name={added ? "check" : "plus"} size={16} />
                    {added ? "Added" : "Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
