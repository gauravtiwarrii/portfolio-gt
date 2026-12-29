"use client";

import Link from "next/link";
import { useEffect } from "react";
import { profile } from "@/data/profile";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page-top pb-[var(--section)]">
      <div className="shell">
        <h1 className="max-w-[40rem] text-display">Something on this page broke.</h1>
        <p className="mt-6 max-w-[34rem] text-lead text-fg-2">
          The rest of the site is fine. Try again, and if it keeps happening, tell me at{" "}
          <a href={`mailto:${profile.email}`} className="link">
            {profile.email}
          </a>
          .{error.digest ? <span className="data mt-3 block text-fg-3">Reference {error.digest}</span> : null}
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <button type="button" className="btn btn-solid btn-lg" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn-line btn-lg">
            Back to the start
          </Link>
        </div>
      </div>
    </div>
  );
}
