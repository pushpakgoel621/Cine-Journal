"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import MovieCard from "@/components/library/MovieCard";
import { GridSkeleton } from "@/components/Skeleton";
import Modal from "@/components/Modal";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import { useEntryDialog } from "@/components/logging/EntryDialogProvider";
import { DEFAULT_EMOTIONS, GENRES, PLATFORMS, toFormData, type WatchLogDTO, type WatchLogFormData } from "@/lib/constants";

type SortField = "createdAt" | "watchedAt" | "rating" | "title";

const SORT_LABELS: Record<SortField, string> = {
  createdAt: "Date added",
  watchedAt: "Date watched",
  rating: "Rating",
  title: "Title",
};

const ORDER_LABELS: Record<SortField, { desc: string; asc: string }> = {
  createdAt: { desc: "Newest first", asc: "Oldest first" },
  watchedAt: { desc: "Most recent first", asc: "Earliest first" },
  rating: { desc: "Highest first", asc: "Lowest first" },
  title: { asc: "A to Z", desc: "Z to A" },
};

const FILTER_KEYS = ["q", "status", "type", "genre", "emotion", "platform"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

const FILTER_NAMES: Record<FilterKey, string> = {
  q: "Title",
  status: "Status",
  type: "Type",
  genre: "Genre",
  emotion: "Feeling",
  platform: "Where",
};

const emptyWatchlistEntry: WatchLogFormData = {
  tmdbId: null,
  mediaType: "movie",
  title: "",
  posterUrl: null,
  genres: [],
  rating: null,
  emotions: [],
  platform: null,
  reviewText: null,
  watchStatus: "TO_WATCH",
};

interface PageData {
  key: string;
  logs: WatchLogDTO[];
  nextCursor: string | null;
  total: number;
}

export default function LibraryClient({
  collections,
  customTags,
  mode = "library",
}: {
  collections: { id: string; title: string }[];
  customTags: string[];
  /** The watchlist is the library locked to films you haven't seen yet. */
  mode?: "library" | "watchlist";
}) {
  const isWatchlist = mode === "watchlist";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { addToast } = useToast();
  const { openEntryDialog } = useEntryDialog();

  // Filters live in the URL, so they survive refreshes and can be shared.
  const filters = useMemo(() => {
    const get = (k: string) => searchParams.get(k) ?? "";
    const sort = (Object.keys(SORT_LABELS) as SortField[]).includes(get("sort") as SortField)
      ? (get("sort") as SortField)
      : "createdAt";
    const order = get("order") === "asc" || get("order") === "desc"
      ? (get("order") as "asc" | "desc")
      : sort === "title" ? "asc" : "desc";
    return {
      q: get("q"),
      status: isWatchlist ? "TO_WATCH" : get("status"),
      type: get("type"),
      genre: get("genre"),
      emotion: get("emotion"),
      platform: get("platform"),
      sort,
      order,
    };
  }, [searchParams, isWatchlist]);

  const [reloadToken, setReloadToken] = useState(0);
  const [page, setPage] = useState<PageData | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [listTarget, setListTarget] = useState<WatchLogDTO | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState(filters.q);
  const [showFilters, setShowFilters] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const apiQuery = useMemo(() => {
    const params = new URLSearchParams();
    for (const key of FILTER_KEYS) if (filters[key]) params.set(key, filters[key]);
    params.set("sortBy", filters.sort);
    params.set("sortOrder", filters.order);
    params.set("limit", "24");
    return params.toString();
  }, [filters]);
  const pageKey = `${apiQuery}#${reloadToken}`;
  const isLoading = page?.key !== pageKey;

  const setParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Title search waits until typing pauses.
  useEffect(() => {
    if (searchText === filters.q) return;
    const timer = setTimeout(() => setParams({ q: searchText.trim() || null }), 350);
    return () => clearTimeout(timer);
  }, [searchText, filters.q, setParams]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/watchlogs?${apiQuery}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((result) =>
        setPage({ key: pageKey, logs: result.data, nextCursor: result.nextCursor, total: result.total ?? 0 })
      )
      .catch((error) => {
        if (error.name === "AbortError") return;
        setPage({ key: pageKey, logs: [], nextCursor: null, total: 0 });
        addToast("Couldn't load your library", "error");
      });
    return () => controller.abort();
  }, [apiQuery, pageKey, addToast]);

  const loadMore = useCallback(async () => {
    if (!page?.nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await fetch(`/api/watchlogs?${apiQuery}&cursor=${page.nextCursor}`);
      if (!res.ok) throw new Error();
      const result = await res.json();
      setPage((prev) =>
        prev && prev.key === pageKey
          ? { ...prev, logs: [...prev.logs, ...result.data], nextCursor: result.nextCursor }
          : prev
      );
    } catch {
      addToast("Couldn't load more films", "error");
    } finally {
      setIsLoadingMore(false);
    }
  }, [page, isLoadingMore, apiQuery, pageKey, addToast]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !page?.nextCursor) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    }, { rootMargin: "400px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [page?.nextCursor, loadMore]);

  const reload = () => setReloadToken((t) => t + 1);

  // Deleting hides the card at once and offers Undo; the request is only sent
  // once the undo window has passed.
  const handleDelete = (log: WatchLogDTO) => {
    setHiddenIds((prev) => new Set(prev).add(log.id));
    // If the tab is closed during the undo window, send the delete on the way out.
    const flush = () => void fetch(`/api/watchlogs/${log.id}`, { method: "DELETE", keepalive: true });
    window.addEventListener("pagehide", flush);
    const stopFlush = () => window.removeEventListener("pagehide", flush);
    const restore = () => {
      stopFlush();
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(log.id);
        return next;
      });
    };
    addToast(`“${log.title}” deleted`, "info", {
      duration: 6000,
      action: { label: "Undo", onClick: restore },
      onExpire: async () => {
        stopFlush();
        try {
          const res = await fetch(`/api/watchlogs/${log.id}`, { method: "DELETE" });
          if (!res.ok && res.status !== 404) throw new Error();
          setPage((prev) =>
            prev ? { ...prev, logs: prev.logs.filter((l) => l.id !== log.id), total: prev.total - 1 } : prev
          );
          restore();
          router.refresh();
        } catch {
          restore();
          addToast(`Couldn't delete “${log.title}”`, "error");
        }
      },
    });
  };

  const handleAddToList = async (collection: { id: string; title: string }) => {
    if (!listTarget) return;
    const log = listTarget;
    setListTarget(null);
    try {
      const res = await fetch(`/api/collections/${collection.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ watchLogId: log.id }),
      });
      if (res.status === 409) {
        addToast(`Already in “${collection.title}”`, "info");
      } else if (!res.ok) {
        throw new Error();
      } else {
        addToast(`Added to “${collection.title}”`, "success");
      }
    } catch {
      addToast("Couldn't add to the list", "error");
    }
  };

  const emotions = [...new Set([...DEFAULT_EMOTIONS, ...customTags])];
  const activeFilters = FILTER_KEYS.filter((k) => filters[k] && !(isWatchlist && k === "status"));
  const visibleLogs = page && !isLoading ? page.logs.filter((l) => !hiddenIds.has(l.id)) : [];
  const total = page && !isLoading ? page.total - hiddenIds.size : 0;
  const filterLabel = (key: FilterKey) =>
    key === "status"
      ? filters.status === "WATCHED" ? "Watched" : "To watch"
      : key === "type"
        ? filters.type === "tv" ? "Series" : "Movies"
        : filters[key];

  return (
    <div className="library">
      <header className="page-header page-header-row">
        <div>
          <p className="eyebrow">{isWatchlist ? "Up next" : "Everything you've logged"}</p>
          <h1>{isWatchlist ? "Watchlist" : "Library"}</h1>
          <p className="page-subtitle" aria-live="polite">
            {isLoading ? "Loading…" : `${total} ${total === 1 ? "title" : "titles"}${activeFilters.length ? " match" : ""}`}
          </p>
        </div>
        <div className="library-toolbar">
          <div className="search-field">
            <Icon name="search" size={18} />
            <label htmlFor="library-search" className="visually-hidden">
              {isWatchlist ? "Search your watchlist" : "Search your library"}
            </label>
            <input
              id="library-search"
              type="search"
              className="form-input"
              placeholder={isWatchlist ? "Search your watchlist…" : "Search titles…"}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <button
            type="button"
            className={`btn btn-secondary ${showFilters ? "is-active" : ""}`}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="library-filters"
          >
            <Icon name="filter" size={18} />
            Filters{activeFilters.filter((k) => k !== "q").length ? ` (${activeFilters.filter((k) => k !== "q").length})` : ""}
          </button>
        </div>
      </header>

      {showFilters && (
        <div id="library-filters" className="filter-panel">
          {!isWatchlist && (
            <div className="filter-group">
              <label htmlFor="f-status">Status</label>
              <select id="f-status" className="form-select" value={filters.status} onChange={(e) => setParams({ status: e.target.value || null })}>
                <option value="">All</option>
                <option value="WATCHED">Watched</option>
                <option value="TO_WATCH">To watch</option>
              </select>
            </div>
          )}
          <div className="filter-group">
            <label htmlFor="f-type">Type</label>
            <select id="f-type" className="form-select" value={filters.type} onChange={(e) => setParams({ type: e.target.value || null })}>
              <option value="">Movies &amp; series</option>
              <option value="movie">Movies</option>
              <option value="tv">Series</option>
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="f-genre">Genre</label>
            <select id="f-genre" className="form-select" value={filters.genre} onChange={(e) => setParams({ genre: e.target.value || null })}>
              <option value="">All</option>
              {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="f-emotion">Feeling</label>
            <select id="f-emotion" className="form-select" value={filters.emotion} onChange={(e) => setParams({ emotion: e.target.value || null })}>
              <option value="">All</option>
              {emotions.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="f-platform">Where</label>
            <select id="f-platform" className="form-select" value={filters.platform} onChange={(e) => setParams({ platform: e.target.value || null })}>
              <option value="">Anywhere</option>
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="f-sort">Sort by</label>
            <select
              id="f-sort"
              className="form-select"
              value={filters.sort}
              onChange={(e) => setParams({ sort: e.target.value === "createdAt" ? null : e.target.value, order: null })}
            >
              {(Object.keys(SORT_LABELS) as SortField[]).map((f) => <option key={f} value={f}>{SORT_LABELS[f]}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="f-order">Order</label>
            <select id="f-order" className="form-select" value={filters.order} onChange={(e) => setParams({ order: e.target.value })}>
              <option value="desc">{ORDER_LABELS[filters.sort].desc}</option>
              <option value="asc">{ORDER_LABELS[filters.sort].asc}</option>
            </select>
          </div>
        </div>
      )}

      {activeFilters.length > 0 && (
        <div className="chip-row" aria-label="Active filters">
          {activeFilters.map((key) => (
            <button
              key={key}
              type="button"
              className="chip"
              onClick={() => {
                if (key === "q") setSearchText("");
                setParams({ [key]: null });
              }}
              aria-label={`Remove filter ${FILTER_NAMES[key]}: ${filterLabel(key)}`}
            >
              <span className="chip-label">{FILTER_NAMES[key]}:</span> {filterLabel(key)}
              <Icon name="close" size={14} />
            </button>
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setSearchText("");
              setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));
            }}
          >
            Clear all
          </button>
        </div>
      )}

      {isLoading ? (
        <GridSkeleton count={12} />
      ) : visibleLogs.length > 0 ? (
        <>
          <div className="movie-grid">
            {visibleLogs.map((log, i) => (
              <MovieCard
                key={log.id}
                log={log}
                priority={i < 6}
                onEdit={() => openEntryDialog({ initialData: toFormData(log), onSaved: reload })}
                onDelete={() => handleDelete(log)}
                onAddToList={() => setListTarget(log)}
                onMarkSeen={
                  log.watchStatus === "TO_WATCH"
                    ? () =>
                        openEntryDialog({
                          title: `Log “${log.title}”`,
                          initialData: { ...toFormData(log), watchStatus: "WATCHED", watchedAt: null },
                          onSaved: reload,
                        })
                    : undefined
                }
              />
            ))}
          </div>
          {page?.nextCursor && (
            <div ref={sentinelRef} className="load-more">
              {isLoadingMore ? (
                <span className="spinner" aria-label="Loading more" />
              ) : (
                <button type="button" className="btn btn-secondary" onClick={loadMore}>
                  Load more
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <Icon name={activeFilters.length ? "search" : "film"} size={32} />
          {activeFilters.length ? (
            <>
              <p>No films match these filters.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearchText("");
                  setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              {isWatchlist ? (
                <>
                  <p>Nothing on your watchlist yet. Find something in Discover, or add a film you mean to see.</p>
                  <div className="empty-actions">
                    <Link href="/discover" className="btn btn-primary">
                      <Icon name="sparkle" size={18} />
                      Discover films
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() =>
                        openEntryDialog({
                          title: "Add to watchlist",
                          initialData: emptyWatchlistEntry,
                          onSaved: reload,
                        })
                      }
                    >
                      <Icon name="plus" size={18} />
                      Add a film
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>Your library is empty. Every film you log will appear here.</p>
                  <button type="button" className="btn btn-primary" onClick={() => openEntryDialog({ onSaved: reload })}>
                    <Icon name="plus" size={18} />
                    Log your first film
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}

      {listTarget && (
        <Modal title={`Add “${listTarget.title}” to a list`} onClose={() => setListTarget(null)} size="sm">
          {collections.length === 0 ? (
            <div className="modal-empty">
              <p>You haven&apos;t made any lists yet.</p>
              <Link href="/my-list" className="btn btn-primary">
                Create a list
              </Link>
            </div>
          ) : (
            <ul className="choice-list">
              {collections.map((c) => (
                <li key={c.id}>
                  <button type="button" className="choice-item" onClick={() => handleAddToList(c)}>
                    <Icon name="list" size={18} />
                    {c.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}
