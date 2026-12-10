// Shown as soon as a link is clicked, while the next page is still being rendered.
export default function Loading() {
  return (
    <div className="dashboard" role="status">
      <span className="visually-hidden">Loading…</span>
      <div className="skeleton" style={{ height: 240, borderRadius: 16 }} aria-hidden="true" />
      <div className="skeleton" style={{ height: 110, borderRadius: 16 }} aria-hidden="true" />
      <div className="skeleton" style={{ height: 280, borderRadius: 16 }} aria-hidden="true" />
    </div>
  );
}
