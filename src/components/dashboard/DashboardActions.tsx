"use client";

import Poster from "@/components/Poster";
import Icon from "@/components/Icon";
import { useEntryDialog } from "@/components/logging/EntryDialogProvider";
import { toFormData, type WatchLogDTO } from "@/lib/constants";

export function LogFilmButton({ label = "Log a film", className = "btn btn-primary" }: { label?: string; className?: string }) {
  const { openEntryDialog } = useEntryDialog();
  return (
    <button type="button" className={className} onClick={() => openEntryDialog()}>
      <Icon name="quill" size={18} />
      {label}
    </button>
  );
}

function timeAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days < 1) return "today";
  if (days < 2) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 730) return `${Math.round(days / 30)} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

/** Watchlist films, each with a one-click way to log it as watched. */
export function WatchlistReminders({ logs }: { logs: WatchLogDTO[] }) {
  const { openEntryDialog } = useEntryDialog();

  return (
    <ul className="watchlist">
      {logs.map((log) => (
        <li key={log.id} className="watchlist-item">
          <div className="watchlist-thumb poster">
            <Poster src={log.posterUrl} title={log.title} sizes="48px" />
          </div>
          <div className="watchlist-text">
            <span className="watchlist-title">{log.title}</span>
            {log.createdAt && <span className="watchlist-meta">Added {timeAgo(log.createdAt)}</span>}
          </div>
          <span className="watchlist-leader" aria-hidden="true" />
          <button
            type="button"
            className="btn btn-link"
            onClick={() =>
              openEntryDialog({
                title: `Log “${log.title}”`,
                initialData: { ...toFormData(log), watchStatus: "WATCHED", watchedAt: null },
              })
            }
          >
            Mark as seen
            <span className="visually-hidden">: {log.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
