"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import MovieCard, { type MovieCardData } from "@/components/library/MovieCard";
import Icon from "@/components/Icon";
import AddFilmsDialog from "@/components/collections/AddFilmsDialog";
import { useToast } from "@/components/Toast";

export default function ListItemsClient({
  collectionId,
  isOwner,
  items: serverItems,
}: {
  collectionId: string;
  isOwner: boolean;
  items: MovieCardData[];
}) {
  const router = useRouter();
  const { addToast } = useToast();
  // Removed cards hide at once; everything else follows the server's list.
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);
  const items = serverItems.filter((i) => !removed.has(i.id));
  const inList = new Set([...items.map((i) => i.id), ...added]);

  const unhide = (id: string) =>
    setRemoved((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

  const handleAdded = (id: string) => {
    unhide(id);
    setAdded((prev) => new Set(prev).add(id));
    router.refresh();
  };

  const remove = async (item: MovieCardData) => {
    setRemoved((prev) => new Set(prev).add(item.id));
    setAdded((prev) => {
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
    try {
      const res = await fetch(`/api/collections/${collectionId}/items`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ watchLogId: item.id }),
      });
      if (!res.ok) throw new Error();
      addToast(`Removed “${item.title}” from this list`, "success");
      router.refresh();
    } catch {
      unhide(item.id);
      addToast("Couldn't remove it from the list", "error");
    }
  };

  return (
    <>
      {isOwner && (
        <div>
          <button type="button" className="btn btn-primary" onClick={() => setIsAdding(true)}>
            <Icon name="plus" size={18} />
            Add films
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty-state">
          <Icon name="film" size={32} />
          <p>This list is empty.</p>
        </div>
      ) : (
        <div className="movie-grid">
          {items.map((item, i) => (
            <MovieCard
              key={item.id}
              log={isOwner ? item : { ...item, tmdbId: null }}
              priority={i < 6}
              onDelete={isOwner ? () => remove(item) : undefined}
              deleteLabel="Remove from list"
            />
          ))}
        </div>
      )}

      {isAdding && (
        <AddFilmsDialog
          collectionId={collectionId}
          inList={inList}
          onAdded={handleAdded}
          onClose={() => setIsAdding(false)}
        />
      )}
    </>
  );
}
