"use client";

import { useState } from "react";

/** Read-only stars, with half stars. */
export function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  return (
    <span className={`stars ${className}`} role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = rating >= n ? "full" : rating >= n - 0.5 ? "half" : "empty";
        return (
          <span key={n} className={`star star-${fill}`} aria-hidden="true">
            ★
          </span>
        );
      })}
    </span>
  );
}

/**
 * Star input in half-star steps. Click the left half of a star for a half
 * rating; arrow keys move by half a star. Clicking the current rating clears it.
 */
export function StarRatingInput({
  value,
  onChange,
  id,
}: {
  value: number;
  onChange: (rating: number) => void;
  id?: string;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  const pick = (rating: number) => onChange(rating === value ? 0 : rating);

  return (
    <div className="star-input">
      <div
        id={id}
        className="star-input-stars"
        role="slider"
        tabIndex={0}
        aria-label="Rating"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-valuetext={value ? `${value} out of 5 stars` : "Not rated"}
        onMouseLeave={() => setHover(0)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(Math.min(5, value + 0.5));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(Math.max(0, value - 0.5));
          } else if (e.key === "Home" || e.key === "Delete" || e.key === "Backspace") {
            e.preventDefault();
            onChange(0);
          }
        }}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const fill = shown >= n ? "full" : shown >= n - 0.5 ? "half" : "empty";
          return (
            <span key={n} className={`star-input-star star-${fill}`}>
              <span aria-hidden="true">★</span>
              {/* Two invisible halves catch the pointer. */}
              <span
                className="star-hit star-hit-left"
                onMouseEnter={() => setHover(n - 0.5)}
                onClick={() => pick(n - 0.5)}
              />
              <span
                className="star-hit star-hit-right"
                onMouseEnter={() => setHover(n)}
                onClick={() => pick(n)}
              />
            </span>
          );
        })}
      </div>
      <span className="star-input-label" aria-hidden="true">
        {value ? `${value} / 5` : "Not rated"}
      </span>
    </div>
  );
}
