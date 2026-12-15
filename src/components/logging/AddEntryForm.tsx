"use client";

import { useId, useState } from "react";
import MovieSearch from "./MovieSearch";
import FeelingsPanel from "./FeelingsPanel";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { StarRatingInput } from "@/components/StarRating";
import { useToast } from "@/components/Toast";
import { GENRES, PLATFORMS, type MediaType, type WatchLogFormData, type WatchStatus } from "@/lib/constants";
import type { TMDbSearchResult } from "@/lib/tmdb";

interface AddEntryFormProps {
  initialData?: WatchLogFormData;
  customTags?: string[];
  onCreateTag?: (tag: string) => void;
  onSuccess?: () => void;
  onCancel?: () => void;
}

function toDateInput(iso: string | null | undefined) {
  const date = iso ? new Date(iso) : new Date();
  // yyyy-mm-dd in the user's local time zone.
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function AddEntryForm({
  initialData,
  customTags,
  onCreateTag,
  onSuccess,
  onCancel,
}: AddEntryFormProps) {
  const isEditing = !!initialData?.id;
  // An entry with no watch date is a watchlist film being logged for the first time.
  const isLogging = !isEditing || !initialData?.watchedAt;
  const { addToast } = useToast();
  const formId = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [tmdbId, setTmdbId] = useState<number | null>(initialData?.tmdbId ?? null);
  const [mediaType, setMediaType] = useState<MediaType>(initialData?.mediaType ?? "movie");
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [year, setYear] = useState("");
  const [genres, setGenres] = useState<string[]>(initialData?.genres ?? []);
  const [tmdbPoster, setTmdbPoster] = useState<string | null>(initialData?.posterUrl ?? null);
  const [customPoster, setCustomPoster] = useState<string | null>(null);
  const [isUploadingPoster, setIsUploadingPoster] = useState(false);

  const [watchStatus, setWatchStatus] = useState<WatchStatus>(initialData?.watchStatus ?? "WATCHED");
  const [rating, setRating] = useState(initialData?.rating ?? 0);
  const [emotions, setEmotions] = useState<string[]>(initialData?.emotions ?? []);
  const [platform, setPlatform] = useState(initialData?.platform ?? "");
  const [reviewText, setReviewText] = useState(initialData?.reviewText ?? "");
  const [watchedOn, setWatchedOn] = useState(toDateInput(initialData?.watchedAt));
  const [rewatch, setRewatch] = useState(initialData?.rewatch ?? false);

  const posterUrl = customPoster ?? tmdbPoster;
  const hasMovie = title.trim().length > 0;

  const handleMovieSelect = (movie: TMDbSearchResult) => {
    setTmdbId(movie.id);
    setMediaType(movie.mediaType);
    setTitle(movie.title);
    setYear(movie.year);
    setGenres(movie.genres);
    setTmdbPoster(movie.posterUrl);
    setCustomPoster(null);
  };

  const clearMovie = () => {
    setTmdbId(null);
    setMediaType("movie");
    setTitle("");
    setYear("");
    setGenres([]);
    setTmdbPoster(null);
    setCustomPoster(null);
  };

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploadingPoster(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setCustomPoster(data.url);
      addToast("Poster uploaded", "success");
    } catch (error) {
      addToast(error instanceof Error ? error.message : "Failed to upload poster", "error");
    } finally {
      setIsUploadingPoster(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasMovie) {
      addToast("Choose a film or series, or type its title", "error");
      return;
    }

    setIsSubmitting(true);
    const watched = watchStatus === "WATCHED";
    // Noon local time, so the date doesn't shift across time zones.
    const watchedAt = watched ? new Date(`${watchedOn}T12:00:00`).toISOString() : null;

    const body = {
      tmdbId,
      mediaType,
      title: title.trim(),
      posterUrl,
      genres,
      rating: watched && rating > 0 ? rating : null,
      emotions: watched ? emotions : [],
      platform: watched ? platform || null : null,
      reviewText: watched ? reviewText.trim() || null : null,
      watchStatus,
      rewatch: watched && rewatch,
      watchedAt,
    };

    try {
      const res = await fetch(isEditing ? `/api/watchlogs/${initialData!.id}` : "/api/watchlogs", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(res.status === 409 && data?.error ? data.error : "Couldn't save the entry. Please try again.");
      }

      addToast(
        watched && isLogging
          ? `“${body.title}” logged`
          : isEditing
            ? `“${body.title}” updated`
            : `“${body.title}” added to your watchlist`,
        "success"
      );
      onSuccess?.();
    } catch (error) {
      addToast(error instanceof Error ? error.message : "Couldn't save the entry. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const showPreview = isEditing || tmdbId !== null;

  const titleField = (
    <div className="form-field">
      <label htmlFor={`${formId}-title`} className="form-label">
        {showPreview ? "Title" : "Type the title yourself"}
      </label>
      <input
        id={`${formId}-title`}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        className="form-input"
        maxLength={500}
      />
    </div>
  );

  const genreField = (
    <div className="form-field">
      <label htmlFor={`${formId}-genre`} className="form-label">
        Genre
      </label>
      <select
        id={`${formId}-genre`}
        value={genres[0] ?? ""}
        onChange={(e) => setGenres(e.target.value ? [e.target.value] : [])}
        className="form-select"
      >
        <option value="">Not set</option>
        {GENRES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
    </div>
  );

  const posterControls = (
    <div className="entry-preview-actions">
      <label className="btn btn-ghost btn-sm file-btn">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="visually-hidden"
          onChange={handlePosterUpload}
          disabled={isUploadingPoster}
        />
        <Icon name="upload" size={16} />
        {isUploadingPoster ? "Uploading…" : posterUrl ? "Use my own poster" : "Upload a poster"}
      </label>
      {customPoster && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCustomPoster(null)}>
          Remove my poster
        </button>
      )}
      {!isEditing && tmdbId !== null && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={clearMovie}>
          Choose another title
        </button>
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="entry-form" aria-describedby={`${formId}-status`}>
      <div className="segmented" role="group" aria-label="Status">
        <button
          type="button"
          className={`segmented-btn ${watchStatus === "WATCHED" ? "is-active" : ""}`}
          aria-pressed={watchStatus === "WATCHED"}
          onClick={() => setWatchStatus("WATCHED")}
        >
          <Icon name="check" size={18} />
          I watched it
        </button>
        <button
          type="button"
          className={`segmented-btn ${watchStatus === "TO_WATCH" ? "is-active" : ""}`}
          aria-pressed={watchStatus === "TO_WATCH"}
          onClick={() => setWatchStatus("TO_WATCH")}
        >
          <Icon name="ticket" size={18} />
          Want to watch
        </button>
      </div>
      <p id={`${formId}-status`} className="visually-hidden">
        {watchStatus === "WATCHED" ? "Logging a film you watched" : "Adding to your watchlist"}
      </p>

      {showPreview ? (
        <div className="entry-preview">
          <div className="entry-preview-poster poster-frame">
            <div className="poster">
              {isUploadingPoster ? (
                <div className="skeleton" aria-label="Uploading" />
              ) : (
                <Poster src={posterUrl} title={title || "Untitled"} sizes="120px" />
              )}
            </div>
          </div>
          <div className="entry-preview-info">
            {isEditing && tmdbId === null ? (
              titleField
            ) : (
              <h3 className="entry-preview-title">{title}</h3>
            )}
            {(year || genres.length > 0) && (
              <p className="entry-preview-meta">{[year, genres.join(" · ")].filter(Boolean).join(" — ")}</p>
            )}
            {isEditing && tmdbId === null && genreField}
            {posterControls}
          </div>
        </div>
      ) : (
        <div className="form-section">
          <MovieSearch onSelect={handleMovieSelect} />
          <div className="form-divider">
            <span>or</span>
          </div>
          {titleField}
          {hasMovie && (
            <div className="form-row">
              {genreField}
              <div className="form-field">
                <span className="form-label">Poster</span>
                {posterControls}
                {customPoster && <p className="form-hint">Poster uploaded.</p>}
              </div>
            </div>
          )}
        </div>
      )}

      {watchStatus === "WATCHED" && (
        <>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor={`${formId}-rating`} className="form-label">
                Rating
              </label>
              <StarRatingInput id={`${formId}-rating`} value={rating} onChange={setRating} />
            </div>
            <div className="form-field">
              <label htmlFor={`${formId}-date`} className="form-label">
                Watched on
              </label>
              <input
                id={`${formId}-date`}
                type="date"
                value={watchedOn}
                max={toDateInput(null)}
                onChange={(e) => setWatchedOn(e.target.value || toDateInput(null))}
                className="form-input"
              />
            </div>
          </div>

          <label className="check-row">
            <input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} />
            <span>
              <Icon name="flip" size={16} /> I&apos;ve seen it before — this is a rewatch
            </span>
          </label>

          <FeelingsPanel
            selected={emotions}
            onChange={setEmotions}
            customTags={customTags}
            onCreateTag={onCreateTag}
          />

          <div className="form-field">
            <label htmlFor={`${formId}-platform`} className="form-label">
              Where did you watch it?
            </label>
            <select
              id={`${formId}-platform`}
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="form-select"
            >
              <option value="">Not set</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-review`} className="form-label">
              Your thoughts <span className="form-label-quiet">(optional)</span>
            </label>
            <textarea
              id={`${formId}-review`}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="What stayed with you?"
              className="form-textarea"
              rows={4}
              maxLength={5000}
            />
          </div>
        </>
      )}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSubmitting || !hasMovie || isUploadingPoster}
        >
          {isSubmitting
            ? "Saving…"
            : watchStatus === "WATCHED" && isLogging
              ? "Log it"
              : isEditing
                ? "Save changes"
                : "Add to watchlist"}
        </button>
      </div>
    </form>
  );
}
