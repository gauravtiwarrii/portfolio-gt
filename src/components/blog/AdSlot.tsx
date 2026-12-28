"use client";

import { useEffect, useRef, useState } from "react";
import { CONSENT_EVENT, readConsent } from "@/lib/consent";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** One labelled ad, after the article, only once a reader has said yes to ads. */
export function AdSlot({ client, slot }: { client: string; slot: string }) {
  const [allowed, setAllowed] = useState(false);
  const pushed = useRef(false);

  useEffect(() => {
    const read = () => setAllowed(readConsent()?.ads === true);
    read();
    window.addEventListener(CONSENT_EVENT, read);
    return () => window.removeEventListener(CONSENT_EVENT, read);
  }, []);

  useEffect(() => {
    if (!allowed) pushed.current = false;
    if (!allowed || pushed.current) return;
    pushed.current = true;
    const src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    if (!document.querySelector(`script[src="${src}"]`)) {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = src;
      document.head.append(script);
    }
    (window.adsbygoogle = window.adsbygoogle ?? []).push({});
  }, [allowed, client]);

  if (!allowed) return null;
  return (
    <aside className="mt-16 border-t border-line pt-4" aria-label="Advertisement">
      <p className="mb-2 text-small text-fg-3">Advertisement</p>
      <ins
        className="adsbygoogle block min-h-[17.5rem]"
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
