// Shared values used by both server and client code.

export const PLATFORMS = [
  "Theater",
  "Netflix",
  "Prime Video",
  "Disney+",
  "HBO Max",
  "Apple TV+",
  "Hulu",
  "YouTube",
  "Local Media",
  "Other",
] as const;

export const DEFAULT_EMOTIONS = [
  "Nostalgic",
  "Thrilled",
  "Tearjerker",
  "Heartwarming",
  "Mind-bending",
  "Suspenseful",
  "Comforting",
  "Disturbing",
  "Inspiring",
  "Hilarious",
] as const;

// TMDb's standard movie genres, by id.
export const GENRE_MAP: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

export const GENRES = Object.values(GENRE_MAP).sort();

export const THEMES = ["traditional", "modern"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "traditional";
export const THEME_COOKIE = "cinejournal-theme";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

// Ratings at or above this appear in the Hall of Fame.
export const HALL_OF_FAME_MIN_RATING = 4.5;

export type WatchStatus = "WATCHED" | "TO_WATCH";

// A watch log as it travels over JSON (dates as ISO strings).
export interface WatchLogDTO {
  id: string;
  tmdbId: number | null;
  title: string;
  posterUrl: string | null;
  genre: string | null;
  genres: string[];
  rating: number | null;
  emotions: string[];
  platform: string | null;
  reviewText: string | null;
  watchStatus: WatchStatus;
  watchedAt: string | null;
  createdAt?: string;
}

// The fields the add/edit form works with.
export interface WatchLogFormData {
  id?: string;
  tmdbId: number | null;
  title: string;
  posterUrl: string | null;
  genres: string[];
  rating: number | null;
  emotions: string[];
  platform: string | null;
  reviewText: string | null;
  watchStatus: WatchStatus;
  watchedAt?: string | null;
}

export function toFormData(log: WatchLogDTO): WatchLogFormData {
  return {
    id: log.id,
    tmdbId: log.tmdbId,
    title: log.title,
    posterUrl: log.posterUrl,
    genres: log.genres.length ? log.genres : log.genre ? [log.genre] : [],
    rating: log.rating,
    emotions: log.emotions,
    platform: log.platform,
    reviewText: log.reviewText,
    watchStatus: log.watchStatus,
    watchedAt: log.watchedAt,
  };
}
