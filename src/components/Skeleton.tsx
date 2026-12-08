export function Skeleton({
  className = "",
  variant = "rect",
}: {
  className?: string;
  variant?: "rect" | "circle" | "text";
}) {
  return <div className={`skeleton skeleton-${variant} ${className}`} aria-hidden="true" />;
}

export function CardSkeleton() {
  return (
    <div className="card-skeleton" aria-hidden="true">
      <div className="poster-frame">
        <div className="poster">
          <Skeleton />
        </div>
      </div>
      <Skeleton variant="text" className="skeleton-line" />
      <Skeleton variant="text" className="skeleton-line skeleton-line-short" />
    </div>
  );
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="movie-grid" role="status" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
