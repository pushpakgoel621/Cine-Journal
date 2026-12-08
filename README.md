# CineJournal

A personal film diary. Log the films you watch with a rating, how they made you feel, where you saw them and what you thought; keep a watchlist; gather films into lists; and share a public profile.

Built with Next.js 16 (App Router), React 19, Auth.js v5, Prisma 6 and PostgreSQL.

## Features

- **Journal entries** with half-star ratings, feelings (including your own saved ones), platform, watch date and review.
- **Film search** powered by TMDb, filling in title, genres and poster. Upload your own poster instead if you like.
- **Library** with search, filters (status, genre, feeling, platform) and sorting, all kept in the URL.
- **Dashboard** with stats, a Hall of Fame (4½ stars and up), your latest entry and your watchlist.
- **Lists** you can keep private or show on your public profile at `/u/<username>`.
- **Two themes**: *Traditional* (a paper film diary, the default) and *Modern* (dark and minimal), saved to your account.

## Getting started

1. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in at least `DATABASE_URL` and `NEXTAUTH_SECRET`. Prisma reads `DATABASE_URL` from `.env`, so put it there too (or in both).

3. Apply the database migrations:

   ```bash
   npx prisma migrate deploy
   ```

4. Start the dev server and open http://localhost:3000:

   ```bash
   npm run dev
   ```

### Upgrading an existing database

Databases created before December 2026 were partly built with `prisma db push`. The migration `20261208120000_sync_collections_and_profile` brings the history up to date and is written to be safe when its tables and columns already exist, so `npx prisma migrate deploy` works on those databases too.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |

## Project layout

```
prisma/              schema and migrations
src/app/             routes (App Router)
  (authenticated)/   signed-in pages: dashboard, library, my-list, profile
  api/               route handlers
  lists/[id]/        a single list (public or owner-only)
  u/[username]/      public profiles
src/components/      UI components
src/lib/             auth, database, validation, TMDb, shared constants
src/proxy.ts         early redirects for signed-out visitors
src/app/globals.css  both themes and all styles
```

Theme tokens live at the top of `globals.css`. Components only use tokens, and each section ends with its theme-specific rules.
