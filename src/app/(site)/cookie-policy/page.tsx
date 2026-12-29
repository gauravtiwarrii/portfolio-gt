import type { Metadata } from "next";
import { CookieChoices } from "@/components/layout/CookieChoices";
import { LegalPage } from "@/components/ui/LegalPage";
import { legal } from "@/content/legal";
import { adsServed } from "@/lib/adsense";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: legal.cookies.title,
  description: legal.cookies.description,
  path: "/cookie-policy",
});

export default function CookiePolicyPage() {
  return (
    <LegalPage doc={legal.cookies} path="/cookie-policy">
      {adsServed() ? (
        <div className="mt-8">
          <CookieChoices className="btn btn-line" />
        </div>
      ) : null}
    </LegalPage>
  );
}
