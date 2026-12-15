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

export type MediaType = "movie" | "tv";

export const MEDIA_LABELS: Record<MediaType, { singular: string; plural: string }> = {
  movie: { singular: "Movie", plural: "Movies" },
  tv: { singular: "Series", plural: "Series" },
};

/** Where a title's page lives. */
export function titleHref(mediaType: MediaType | string | null | undefined, tmdbId: number) {
  return mediaType === "tv" ? `/series/${tmdbId}` : `/film/${tmdbId}`;
}

/** Key for a title: TMDb ids are only unique within movies or within series. */
export function titleKey(mediaType: MediaType | string | null | undefined, tmdbId: number) {
  return `${mediaType === "tv" ? "tv" : "movie"}:${tmdbId}`;
}

// TMDb's genres (movies and series), by id.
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
  // Series-only genres.
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};

/** Genre ids TMDb accepts for each type, for the Discover filters. */
export const MOVIE_GENRE_IDS = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53, 10752, 37];
export const TV_GENRE_IDS = [10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764, 10765, 10766, 10767, 10768, 37];

// Original languages worth offering as a filter (ISO 639-1, as TMDb uses).
export const LANGUAGES: { code: string; name: string }[] = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "ta", name: "Tamil" },
  { code: "te", name: "Telugu" },
  { code: "ml", name: "Malayalam" },
  { code: "kn", name: "Kannada" },
  { code: "bn", name: "Bengali" },
  { code: "mr", name: "Marathi" },
  { code: "pa", name: "Punjabi" },
  { code: "ko", name: "Korean" },
  { code: "ja", name: "Japanese" },
  { code: "zh", name: "Chinese" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "ru", name: "Russian" },
  { code: "tr", name: "Turkish" },
  { code: "th", name: "Thai" },
  { code: "ar", name: "Arabic" },
  { code: "sv", name: "Swedish" },
  { code: "da", name: "Danish" },
  { code: "pl", name: "Polish" },
  { code: "id", name: "Indonesian" },
];

export const GENRES = Object.values(GENRE_MAP).sort();

// The browser's IANA time zone, so dates and months match the viewer's calendar.
export const TZ_COOKIE = "cinejournal-tz";

// Regions offered for release dates and where-to-watch (TMDb region codes).
export const REGIONS: { code: string; name: string }[] = [
  { code: "AU", name: "Australia" },
  { code: "BR", name: "Brazil" },
  { code: "CA", name: "Canada" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "IN", name: "India" },
  { code: "IE", name: "Ireland" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "MX", name: "Mexico" },
  { code: "NL", name: "Netherlands" },
  { code: "NZ", name: "New Zealand" },
  { code: "SG", name: "Singapore" },
  { code: "ZA", name: "South Africa" },
  { code: "KR", name: "South Korea" },
  { code: "ES", name: "Spain" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
];

// Ratings at or above this appear in the Hall of Fame.
export const HALL_OF_FAME_MIN_RATING = 4.5;

export type WatchStatus = "WATCHED" | "TO_WATCH";

// A watch log as it travels over JSON (dates as ISO strings).
export interface WatchLogDTO {
  id: string;
  tmdbId: number | null;
  mediaType: MediaType;
  title: string;
  posterUrl: string | null;
  genre: string | null;
  genres: string[];
  rating: number | null;
  emotions: string[];
  platform: string | null;
  reviewText: string | null;
  watchStatus: WatchStatus;
  rewatch?: boolean;
  watchedAt: string | null;
  createdAt?: string;
}

// The fields the add/edit form works with.
export interface WatchLogFormData {
  id?: string;
  tmdbId: number | null;
  mediaType?: MediaType;
  title: string;
  posterUrl: string | null;
  genres: string[];
  rating: number | null;
  emotions: string[];
  platform: string | null;
  reviewText: string | null;
  watchStatus: WatchStatus;
  rewatch?: boolean;
  watchedAt?: string | null;
}

export function toFormData(log: WatchLogDTO): WatchLogFormData {
  return {
    id: log.id,
    tmdbId: log.tmdbId,
    mediaType: log.mediaType,
    title: log.title,
    posterUrl: log.posterUrl,
    genres: log.genres.length ? log.genres : log.genre ? [log.genre] : [],
    rating: log.rating,
    emotions: log.emotions,
    platform: log.platform,
    reviewText: log.reviewText,
    watchStatus: log.watchStatus,
    rewatch: log.rewatch ?? false,
    watchedAt: log.watchedAt,
  };
}
