import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getTimeZone } from "@/lib/locale";
import { dayKey, daysInMonth, monthName, startOfMonth, weekday, zonedParts } from "@/lib/dates";
import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { Stars } from "@/components/StarRating";
import { LogFilmButton } from "@/components/dashboard/DashboardActions";
import { titleHref } from "@/lib/constants";

export const metadata: Metadata = { title: "Diary" };

type Props = { searchParams: Promise<{ month?: string }> };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthParam(year: number, month: number) {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function DiaryPage({ searchParams }: Props) {
  const session = await auth();
  const userId = session!.user!.id!;
  const timeZone = await getTimeZone();
  const today = zonedParts(new Date(), timeZone);

  // ?month=YYYY-MM, defaulting to this month; future months aren't shown.
  const match = (await searchParams).month?.match(/^(\d{4})-(\d{2})$/);
  let year = match ? Number(match[1]) : today.year;
  let month = match ? Number(match[2]) : today.month;
  if (month < 1 || month > 12 || year < 1900 || year * 12 + month > today.year * 12 + today.month) {
    year = today.year;
    month = today.month;
  }
  const isCurrentMonth = year === today.year && month === today.month;

  const logs = await prisma.watchLog.findMany({
    where: {
      userId,
      watchStatus: "WATCHED",
      watchedAt: { gte: startOfMonth(year, month, timeZone), lt: startOfMonth(year, month + 1, timeZone) },
    },
    orderBy: { watchedAt: "asc" },
  });

  const byDay = new Map<number, typeof logs>();
  for (const log of logs) {
    const day = zonedParts(log.watchedAt!, timeZone).day;
    byDay.set(day, [...(byDay.get(day) ?? []), log]);
  }

  const total = daysInMonth(year, month);
  // Monday-first grid: blanks before the 1st.
  const leading = (weekday(year, month, 1) + 6) % 7;
  const cells: (number | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const todayKey = dayKey(new Date(), timeZone);
  const keyFor = (day: number) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const rated = logs.filter((l) => l.rating != null);
  const avg = rated.length ? (rated.reduce((s, l) => s + l.rating!, 0) / rated.length).toFixed(1) : null;

  return (
    <div className="diary">
      <header className="page-header page-header-row">
        <div>
          <p className="eyebrow">Diary</p>
          <h1>
            {monthName(month)} <span className="muted-text">{year}</span>
          </h1>
          <p className="page-subtitle">
            {logs.length === 0
              ? "No films logged this month."
              : `${logs.length} ${logs.length === 1 ? "film" : "films"} on ${byDay.size} ${byDay.size === 1 ? "day" : "days"}${avg ? ` · average ${avg}★` : ""}`}
          </p>
        </div>
        <div className="diary-nav">
          <Link href={`/diary?month=${monthParam(year, month - 1)}`} className="icon-btn" aria-label="Previous month">
            <Icon name="chevronLeft" size={20} />
          </Link>
          {!isCurrentMonth && (
            <Link href="/diary" className="btn btn-secondary btn-sm">
              This month
            </Link>
          )}
          {isCurrentMonth ? (
            <span className="icon-btn is-disabled" aria-hidden="true">
              <Icon name="chevronRight" size={20} />
            </span>
          ) : (
            <Link href={`/diary?month=${monthParam(year, month + 1)}`} className="icon-btn" aria-label="Next month">
              <Icon name="chevronRight" size={20} />
            </Link>
          )}
          <LogFilmButton />
        </div>
      </header>

      <div className="calendar" role="grid" aria-label={`${monthName(month)} ${year}`}>
        <div className="calendar-row calendar-head" role="row">
          {WEEKDAYS.map((d) => (
            <span key={d} role="columnheader" className="calendar-weekday">
              {d}
            </span>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, week) => (
          <div key={week} className="calendar-row" role="row">
            {cells.slice(week * 7, week * 7 + 7).map((day, i) => {
              if (day == null) return <span key={i} role="gridcell" className="calendar-cell is-blank" />;
              const films = byDay.get(day) ?? [];
              const first = films[0];
              return (
                <div
                  key={i}
                  role="gridcell"
                  className={`calendar-cell ${films.length ? "has-films" : ""} ${keyFor(day) === todayKey ? "is-today" : ""}`}
                >
                  <span className="calendar-day">{day}</span>
                  {first && (
                    <Link
                      href={first.tmdbId != null ? titleHref(first.mediaType, first.tmdbId) : `/library?q=${encodeURIComponent(first.title)}`}
                      className="calendar-poster poster"
                      aria-label={films.map((f) => f.title).join(", ")}
                    >
                      <Poster src={first.posterUrl} title={first.title} sizes="120px" />
                      {films.length > 1 && <span className="calendar-more">+{films.length - 1}</span>}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {logs.length > 0 && (
        <section className="section" aria-labelledby="entries-heading">
          <div className="section-heading">
            <h2 id="entries-heading">Entries</h2>
          </div>
          <ol className="diary-list">
            {[...logs].reverse().map((log) => {
              const day = zonedParts(log.watchedAt!, timeZone).day;
              const body = (
                <>
                  <span className="diary-date">
                    <span className="diary-date-day">{day}</span>
                    <span className="diary-date-wd">
                      {WEEKDAYS[(weekday(year, month, day) + 6) % 7]}
                    </span>
                  </span>
                  <span className="diary-thumb poster">
                    <Poster src={log.posterUrl} title={log.title} sizes="56px" />
                  </span>
                  <span className="diary-text">
                    <span className="diary-title">
                      {log.title}
                      {log.rewatch && <span className="badge badge-violet">Rewatch</span>}
                    </span>
                    <span className="diary-meta">
                      {log.rating != null && <Stars rating={log.rating} />}
                      {log.platform && <span>{log.platform}</span>}
                    </span>
                    {log.reviewText && <span className="diary-review">{log.reviewText}</span>}
                  </span>
                </>
              );
              return (
                <li key={log.id}>
                  {log.tmdbId != null ? (
                    <Link href={titleHref(log.mediaType, log.tmdbId)} className="diary-entry">
                      {body}
                    </Link>
                  ) : (
                    <div className="diary-entry">{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
