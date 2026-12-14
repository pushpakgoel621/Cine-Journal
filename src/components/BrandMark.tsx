/** The CineJournal logo mark: a film strip with a play button. Colours follow the theme. */
export default function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--logo-a)" />
          <stop offset="1" stopColor="var(--logo-b)" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#bm-g)" />
      <g fill="#fff" opacity=".55">
        {[6, 15, 24, 33].map((y) => (
          <g key={y}>
            <rect x="4" y={y} width="3" height="4" rx="1" />
            <rect x="33" y={y} width="3" height="4" rx="1" />
          </g>
        ))}
      </g>
      <path d="M15.5 11.5v17l14-8.5z" fill="#fff" />
    </svg>
  );
}
