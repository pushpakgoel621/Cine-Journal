import type { WatchLog } from "@/generated/prisma/client";
import type { WatchLogDTO } from "@/lib/constants";

/** A watch log ready to pass to a client component (dates as ISO strings). */
export function toDTO(log: WatchLog): WatchLogDTO {
  return {
    id: log.id,
    tmdbId: log.tmdbId,
    mediaType: log.mediaType,
    title: log.title,
    posterUrl: log.posterUrl,
    genre: log.genre,
    genres: log.genres,
    rating: log.rating,
    emotions: log.emotions,
    platform: log.platform,
    reviewText: log.reviewText,
    watchStatus: log.watchStatus,
    rewatch: log.rewatch,
    watchedAt: log.watchedAt?.toISOString() ?? null,
    createdAt: log.createdAt.toISOString(),
  };
}
