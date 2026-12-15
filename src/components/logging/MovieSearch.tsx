"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Icon from "@/components/Icon";
import type { TMDbSearchResult } from "@/lib/tmdb";

export default function MovieSearch({
  onSelect,
  label = "Find a film or series",
  hideLabel = false,
  placeholder = "Search by title…",
  className = "",
  noResultsHint = "No matches. You can type the title yourself below.",
}: {
  onSelect: (movie: TMDbSearchResult) => void;
  label?: string;
  hideLabel?: boolean;
  placeholder?: string;
  className?: string;
  noResultsHint?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TMDbSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const inputId = `${listId}-input`;

  const search = async (q: string) => {
    requestRef.current?.abort();
    if (q.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      setNoResults(false);
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q.trim())}`, {
        signal: controller.signal,
      });
      const data = await res.json();
      const list: TMDbSearchResult[] = data.results || [];
      setResults(list);
      setIsOpen(list.length > 0);
      setNoResults(list.length === 0);
      setActiveIndex(-1);
    } catch (error) {
      if ((error as Error).name !== "AbortError") setResults([]);
    } finally {
      if (requestRef.current === controller) setIsLoading(false);
    }
  };

  const handleInputChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(value), 300);
  };

  const handleSelect = (movie: TMDbSearchResult) => {
    setQuery("");
    setIsOpen(false);
    setResults([]);
    onSelect(movie);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === "Escape") {
      // Close the list without closing the surrounding dialog.
      e.stopPropagation();
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      requestRef.current?.abort();
    };
  }, []);

  return (
    <div className={`movie-search ${className}`} ref={containerRef}>
      <label htmlFor={inputId} className={hideLabel ? "visually-hidden" : "form-label"}>
        {label}
      </label>
      <div className="movie-search-input-wrapper">
        <Icon name="search" size={18} className="movie-search-icon" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="form-input movie-search-input"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        />
        {isLoading && <span className="spinner" aria-label="Searching" />}
      </div>
      {noResults && !isLoading && query.trim().length >= 2 && (
        <p className="form-hint movie-search-hint">{noResultsHint}</p>
      )}

      {isOpen && (
        <ul className="movie-search-dropdown" role="listbox" id={listId}>
          {results.map((movie, index) => (
            <li
              key={`${movie.mediaType}-${movie.id}`}
              id={`${listId}-${index}`}
              className={`movie-search-item ${index === activeIndex ? "is-active" : ""}`}
              onClick={() => handleSelect(movie)}
              onMouseEnter={() => setActiveIndex(index)}
              role="option"
              aria-selected={index === activeIndex}
            >
              <div className="movie-search-thumb">
                {movie.posterUrl ? (
                  <Image src={movie.posterUrl} alt="" width={40} height={60} sizes="40px" />
                ) : (
                  <Icon name="film" size={18} />
                )}
              </div>
              <div className="movie-search-info">
                <span className="movie-search-title">{movie.title}</span>
                <span className="movie-search-meta">
                  {[movie.mediaType === "tv" ? "Series" : null, movie.year, movie.genres.slice(0, 2).join(" · ")]
                    .filter(Boolean)
                    .join(" — ")}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
