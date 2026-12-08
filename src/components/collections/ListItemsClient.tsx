"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import MovieCard, { type MovieCardData } from "@/components/library/MovieCard";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";

export default function ListItemsClient({
  collectionId,
  isOwner,
  items: initialItems,
}: {
  collectionId: string;
  isOwner: boolean;
  items: MovieCardData[];
}) {
  const router = useRouter();
  const { addToast } = useToast();
  const [items, setItems] = useState(initialItems);

  const remove = async (item: MovieCardData) => {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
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
      setItems(initialItems);
      addToast("Couldn't remove it from the list", "error");
    }
  };

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <Icon name="film" size={32} />
        <p>This list is empty.</p>
        {isOwner && (
          <Link href="/library" className="btn btn-primary">
            Add films from your library
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="movie-grid">
      {items.map((item, i) => (
        <MovieCard
          key={item.id}
          log={item}
          priority={i < 6}
          onDelete={isOwner ? () => remove(item) : undefined}
          deleteLabel="Remove from list"
        />
      ))}
    </div>
  );
}
