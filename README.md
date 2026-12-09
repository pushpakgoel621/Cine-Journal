# CineJournal

Log the films you watch, build a watchlist, see where to stream it, and get a year in review of your cinema life. Rate films, tag how they made you feel, track rewatches, gather films into lists, and share a public profile.

Built with Next.js 16 (App Router), React 19, Auth.js v5, Prisma 6 and PostgreSQL.

## Features

- **Logging** with half-star ratings, feelings (including your own saved ones), platform, watch date, review and rewatches (detected automatically when you log a film again).
- **Film pages** for every film: backdrop, director, cast, trailer, where to stream, rent or buy in your region, and your own history with it.
- **Home**: the backdrop of your latest film, *Tonight's Pick* from your watchlist (with a shuffle), ticket-stub stats (films, hours watched, average rating, this month, week streak, top genre), *Up Next* with streaming badges, release countdowns for watchlist films that aren't out yet, a ranked Hall of Fame, this month as a film strip, and your year so far.
- **Watchlist**, **Library** (search, filters and sorting kept in the URL) and a **Diary** calendar by month.
- **Discover**: trending, in cinemas and coming soon in your region, and all-time greats, each one tap from your watchlist.
- **Year in review** at `/recap/<year>` with a downloadable share card.
- **Lists** you can keep private or show on your public profile at `/u/<username>`.
- **Global film search** in the header.

Film details come from TMDb and are cached in the `films` table for a week. Entries logged before the cache existed are filled in automatically in the background when you open Home.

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

Databases created before December 2026 were built with `prisma db push`, so they have no migration history. On such a database, first mark the original migration as already applied, then deploy the rest:

```bash
npx prisma migrate resolve --applied 20260320174456_init
npx prisma migrate deploy
```

The later migrations are written to be safe when their tables and columns already exist. Check with `npx prisma migrate status`.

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
  (authenticated)/   signed-in pages: dashboard, library, watchlist, diary,
                     discover, film/[tmdbId], recap/[year], my-list, profile
  api/               route handlers
  lists/[id]/        a single list (public or owner-only)
  u/[username]/      public profiles
src/components/      UI components
src/lib/             auth, database, validation, TMDb and the film cache,
                     time-zone date maths, stats, recap, shared constants
src/proxy.ts         early redirects for signed-out visitors
src/app/globals.css  the cinema theme and all styles
```

Colour, type and spacing tokens live at the top of `globals.css`.

Dates such as "this month", the diary and streaks follow the viewer's time zone, which the browser reports in a cookie. Region (for streaming services and release dates) comes from the profile setting, then the browser's language, then `DEFAULT_REGION`.
