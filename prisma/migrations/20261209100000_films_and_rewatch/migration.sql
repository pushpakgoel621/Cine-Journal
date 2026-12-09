-- AlterTable
ALTER TABLE "watch_logs" ADD COLUMN IF NOT EXISTS "rewatch" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE IF NOT EXISTS "films" (
    "tmdbId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "releaseDate" TEXT,
    "year" INTEGER,
    "runtime" INTEGER,
    "overview" TEXT,
    "tagline" TEXT,
    "posterPath" TEXT,
    "backdropPath" TEXT,
    "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "directors" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cast" JSONB NOT NULL DEFAULT '[]',
    "trailerKey" TEXT,
    "providers" JSONB NOT NULL DEFAULT '{}',
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "films_pkey" PRIMARY KEY ("tmdbId")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "watch_logs_userId_watchedAt_idx" ON "watch_logs"("userId", "watchedAt");
