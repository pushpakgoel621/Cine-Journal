-- Auth.js stores emailVerified on users created through OAuth (Google).
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "emailVerified" TIMESTAMP(3);

-- A film can have several genres; "genre" stays as the primary one.
ALTER TABLE "watch_logs" ADD COLUMN IF NOT EXISTS "genres" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Backfill from the single-genre column.
UPDATE "watch_logs" SET "genres" = ARRAY["genre"] WHERE "genre" IS NOT NULL AND cardinality("genres") = 0;
