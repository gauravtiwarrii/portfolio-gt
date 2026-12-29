"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CONSENT_OPEN_EVENT, readConsent, writeConsent } from "@/lib/consent";

/**
 * Asks about advertising cookies, and only where ads can appear: article pages.
 * The footer's "Cookie choices" reopens it anywhere. It never blocks the page.
 */
export function ConsentBanner() {
  const pathname = usePathname();
  const [reopened, setReopened] = useState(false);
  const [undecided, setUndecided] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setUndecided(!readConsent()), 1200);
    const reopen = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
    };
  }, []);

  const onArticle = pathname.startsWith("/blog/");
  if (!reopened && !(undecided && onArticle)) return null;

  function decide(ads: boolean) {
    writeConsent(ads);
    setReopened(false);
    setUndecided(false);
  }

  return (
    <section
      aria-label="Cookie choices"
      className="no-print fixed inset-x-3 bottom-3 z-60 mx-auto max-w-2xl rounded-3 bg-surface p-5 shadow-3 sm:p-6"
    >
      <p className="text-small text-fg-2">
        Articles can show ads from Google AdSense, which sets cookies. Ads load only if you allow
        them, and the site works the same either way.{" "}
        <Link href="/cookie-policy" className="link">
          Cookie policy
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-line btn-sm" onClick={() => decide(false)}>
          No ads
        </button>
        <button type="button" className="btn btn-line btn-sm" onClick={() => decide(true)}>
          Allow ads
        </button>
      </div>
    </section>
  );
}
