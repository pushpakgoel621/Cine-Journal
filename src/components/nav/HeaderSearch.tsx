"use client";

import { useRouter } from "next/navigation";
import MovieSearch from "@/components/logging/MovieSearch";

/** Search any film from the header and jump to its page. */
export default function HeaderSearch() {
  const router = useRouter();
  return (
    <MovieSearch
      className="header-search"
      label="Search films"
      hideLabel
      placeholder="Search any film…"
      noResultsHint="No films match that title."
      onSelect={(movie) => router.push(`/film/${movie.id}`)}
    />
  );
}
