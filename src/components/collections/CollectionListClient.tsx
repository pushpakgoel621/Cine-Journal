"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import Poster from "@/components/Poster";
import { ConfirmDialog } from "@/components/Modal";
import { useToast } from "@/components/Toast";

export interface CollectionSummary {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  count: number;
  previews: { id: string; title: string; posterUrl: string | null }[];
}

export default function CollectionListClient({ initialCollections }: { initialCollections: CollectionSummary[] }) {
  const router = useRouter();
  const { addToast } = useToast();
  const formId = useId();
  const [collections, setCollections] = useState(initialCollections);
  const [isCreating, setIsCreating] = useState(initialCollections.length === 0);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [toDelete, setToDelete] = useState<CollectionSummary | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description: description || null, isPublic }),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setCollections((prev) => [
        { id: created.id, title: created.title, description: created.description, isPublic: created.isPublic, count: 0, previews: [] },
        ...prev,
      ]);
      setIsCreating(false);
      setTitle("");
      setDescription("");
      setIsPublic(true);
      addToast(`List “${created.title}” created`, "success");
      router.refresh();
    } catch {
      addToast("Couldn't create the list", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    const target = toDelete;
    setToDelete(null);
    if (!target) return;
    try {
      const res = await fetch(`/api/collections/${target.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setCollections((prev) => prev.filter((c) => c.id !== target.id));
      addToast(`List “${target.title}” deleted`, "success");
      router.refresh();
    } catch {
      addToast("Couldn't delete the list", "error");
    }
  };

  return (
    <div className="collections">
      {!isCreating && (
        <button type="button" className="btn btn-primary" onClick={() => setIsCreating(true)}>
          <Icon name="plus" size={18} />
          New list
        </button>
      )}

      {isCreating && (
        <form onSubmit={handleCreate} className="card create-list-form">
          <h2 className="card-title">A new list</h2>
          <div className="form-field">
            <label htmlFor={`${formId}-title`} className="form-label">
              Name
            </label>
            <input
              id={`${formId}-title`}
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Rainy Sunday films"
              maxLength={100}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-desc`} className="form-label">
              Description <span className="form-label-quiet">(optional)</span>
            </label>
            <textarea
              id={`${formId}-desc`}
              className="form-textarea"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            <span>Show this list on my public profile</span>
          </label>
          <div className="form-actions">
            {collections.length > 0 && (
              <button type="button" className="btn btn-secondary" onClick={() => setIsCreating(false)}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={isSaving || !title.trim()}>
              {isSaving ? "Saving…" : "Create list"}
            </button>
          </div>
        </form>
      )}

      {collections.length > 0 ? (
        <ul className="list-grid">
          {collections.map((c) => (
            <li key={c.id} className="list-card">
              <Link href={`/lists/${c.id}`} className="list-card-link">
                <div className="list-card-posters" aria-hidden="true">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="poster">
                      {c.previews[i] ? <Poster src={c.previews[i].posterUrl} title={c.previews[i].title} sizes="80px" /> : null}
                    </div>
                  ))}
                </div>
                <h3 className="list-card-title">{c.title}</h3>
                {c.description && <p className="list-card-desc">{c.description}</p>}
              </Link>
              <div className="list-card-meta">
                <span>
                  {c.count} {c.count === 1 ? "film" : "films"}
                </span>
                <span className="list-card-visibility">
                  <Icon name={c.isPublic ? "globe" : "lock"} size={14} />
                  {c.isPublic ? "Public" : "Private"}
                </span>
                <button
                  type="button"
                  className="icon-btn icon-btn-danger"
                  onClick={() => setToDelete(c)}
                  aria-label={`Delete list ${c.title}`}
                  title="Delete list"
                >
                  <Icon name="trash" size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        !isCreating && (
          <div className="empty-state">
            <Icon name="list" size={32} />
            <p>You haven&apos;t made any lists yet.</p>
          </div>
        )
      )}

      {collections.length > 0 && (
        <p className="form-hint">Open a list and press “Add films”, or use the list button on any poster in your library.</p>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this list?"
          message={
            <>
              “{toDelete.title}” will be deleted. The films stay in your library.
            </>
          }
          confirmLabel="Delete list"
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
