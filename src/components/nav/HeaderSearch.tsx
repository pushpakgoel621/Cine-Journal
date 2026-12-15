"use client";

import { useRouter } from "next/navigation";
import MovieSearch from "@/components/logging/MovieSearch";
import { titleHref } from "@/lib/constants";

/** Search any film from the header and jump to its page. */
export default function HeaderSearch() {
  const router = useRouter();
  return (
    <MovieSearch
      className="header-search"
      label="Search films and series"
      hideLabel
      placeholder="Search any film or series…"
      noResultsHint="Nothing matches that title."
      onSelect={(movie) => router.push(titleHref(movie.mediaType, movie.id))}
    />
  );
}
