import Link from "next/link";
import Icon from "@/components/Icon";

export default function NotFound() {
  return (
    <main id="main" className="auth-page">
      <div className="auth-card not-found">
        <Icon name="film" size={36} />
        <p className="eyebrow">Reel missing</p>
        <h1 className="auth-title">This page isn&apos;t in the archive</h1>
        <p>It may have been moved, made private, or never existed.</p>
        <Link href="/" className="btn btn-primary">
          Back to CineJournal
        </Link>
      </div>
    </main>
  );
}
