"use client";

import { useEffect } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="auth-page">
      <div className="auth-card not-found" role="alert">
        <Icon name="film" size={36} />
        <p className="eyebrow">Scene interrupted</p>
        <h1 className="auth-title">Something went wrong</h1>
        <p>The page couldn&apos;t be shown. Trying again usually helps.</p>
        <div className="form-actions">
          <Link href="/dashboard" className="btn btn-secondary">
            Go to dashboard
          </Link>
          <button type="button" className="btn btn-primary" onClick={() => unstable_retry()}>
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
