-- Movies and series share TMDb's id space only per type, so the type is part of a title's identity.
CREATE TYPE "MediaType" AS ENUM ('movie', 'tv');

ALTER TABLE "watch_logs" ADD COLUMN "mediaType" "MediaType" NOT NULL DEFAULT 'movie';
DROP INDEX IF EXISTS "watch_logs_tmdbId_idx";
CREATE INDEX "watch_logs_tmdbId_mediaType_idx" ON "watch_logs"("tmdbId", "mediaType");

ALTER TABLE "films" ADD COLUMN "mediaType" "MediaType" NOT NULL DEFAULT 'movie',
ADD COLUMN "seasons" INTEGER,
ADD COLUMN "episodes" INTEGER,
ADD COLUMN "status" TEXT,
ADD COLUMN "language" TEXT;
ALTER TABLE "films" DROP CONSTRAINT "films_pkey";
ALTER TABLE "films" ADD CONSTRAINT "films_pkey" PRIMARY KEY ("tmdbId", "mediaType");
