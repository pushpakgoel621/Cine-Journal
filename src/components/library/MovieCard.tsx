"use client";

import { useState } from "react";
import Link from "next/link";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { Stars } from "@/components/StarRating";
import { titleHref, type MediaType } from "@/lib/constants";

export interface MovieCardData {
  id: string;
  tmdbId?: number | null;
  mediaType?: MediaType;
  title: string;
  posterUrl: string | null;
  genre: string | null;
  genres?: string[];
  rating: number | null;
  watchStatus: "WATCHED" | "TO_WATCH";
  rewatch?: boolean;
  watchedAt: string | null;
  emotions?: string[];
  platform?: string | null;
  reviewText?: string | null;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Poster card. Selecting the poster turns it over to show the journal details,
 * and selecting the back turns it over again. Edit, add-to-list and delete sit
 * on the front so they're easy to find.
 */
export default function MovieCard({
  log,
  onEdit,
  onDelete,
  onAddToList,
  onMarkSeen,
  deleteLabel = "Delete",
  priority = false,
}: {
  log: MovieCardData;
  onEdit?: () => void;
  onDelete?: () => void;
  onAddToList?: () => void;
  /** Shown for watchlist films: log it as watched. */
  onMarkSeen?: () => void;
  /** Name of the delete action, e.g. "Remove from list". */
  deleteLabel?: string;
  priority?: boolean;
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const genres = log.genres?.length ? log.genres : log.genre ? [log.genre] : [];
  const hasActions = !!(onEdit || onDelete || onAddToList || onMarkSeen);

  return (
    <article className={`movie-card ${isFlipped ? "is-flipped" : ""}`}>
      <div className="movie-card-inner">
        <div className="movie-card-face movie-card-front" inert={isFlipped}>
          <button
            type="button"
            className="movie-card-flip"
            onClick={() => setIsFlipped(true)}
            aria-label={`${log.title}: show details`}
          >
            <span className="poster-frame">
              <span className="poster">
                <Poster src={log.posterUrl} title={log.title} priority={priority} />
                {log.watchStatus === "TO_WATCH" && <span className="poster-badge">Watchlist</span>}
                {log.rewatch && <span className="poster-badge poster-badge-alt">Rewatch</span>}
                {log.rating != null && (
                  <span className="poster-rating">
                    <span aria-hidden="true">★</span> {log.rating}
                  </span>
                )}
              </span>
            </span>
          </button>
          <div className="movie-card-caption">
            <span className="movie-card-title">{log.title}</span>
            {log.rating != null ? (
              <Stars rating={log.rating} className="movie-card-stars" />
            ) : (
              <span className="movie-card-sub">
                {log.watchStatus === "TO_WATCH" ? "On your watchlist" : "Not rated"}
              </span>
            )}
          </div>
        </div>

        <div
          className="movie-card-face movie-card-back"
          inert={!isFlipped}
          onClick={() => setIsFlipped(false)}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
              e.preventDefault();
              setIsFlipped(false);
            }
          }}
          role="button"
          tabIndex={isFlipped ? 0 : -1}
          aria-label={`${log.title}: turn back over`}
        >
          <h3 className="movie-card-back-title">{log.title}</h3>
          {log.rating != null && <Stars rating={log.rating} />}
          <dl className="movie-card-details">
            {genres.length > 0 && (
              <div>
                <dt>Genre</dt>
                <dd>{genres.slice(0, 3).join(", ")}</dd>
              </div>
            )}
            {log.watchedAt && (
              <div>
                <dt>Seen</dt>
                <dd>{formatDate(log.watchedAt)}</dd>
              </div>
            )}
            {log.platform && (
              <div>
                <dt>Where</dt>
                <dd>{log.platform}</dd>
              </div>
            )}
          </dl>
          {log.emotions && log.emotions.length > 0 && (
            <p className="movie-card-feelings">Felt {log.emotions.slice(0, 4).join(" · ").toLowerCase()}</p>
          )}
          {log.reviewText && <p className="movie-card-review">{log.reviewText}</p>}
          <div className="movie-card-back-actions">
            {log.tmdbId != null && (
              <Link
                href={titleHref(log.mediaType, log.tmdbId)}
                className="btn btn-secondary btn-sm"
                onClick={(e) => e.stopPropagation()}
              >
                <Icon name="film" size={16} />
                {log.mediaType === "tv" ? "Series page" : "Film page"}
              </Link>
            )}
          </div>
        </div>
      </div>

      {hasActions && !isFlipped && (
        <div className="movie-card-actions">
          {onMarkSeen && (
            <button type="button" className="icon-btn icon-btn-primary" onClick={onMarkSeen} aria-label={`Mark ${log.title} as seen`} title="Mark as seen">
              <Icon name="check" size={18} />
            </button>
          )}
          {onAddToList && (
            <button type="button" className="icon-btn" onClick={onAddToList} aria-label={`Add ${log.title} to a list`} title="Add to a list">
              <Icon name="listAdd" size={18} />
            </button>
          )}
          {onEdit && (
            <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Edit ${log.title}`} title="Edit">
              <Icon name="edit" size={18} />
            </button>
          )}
          {onDelete && (
            <button type="button" className="icon-btn icon-btn-danger" onClick={onDelete} aria-label={`${deleteLabel}: ${log.title}`} title={deleteLabel}>
              <Icon name="trash" size={18} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
