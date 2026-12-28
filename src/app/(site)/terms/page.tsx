import type { Metadata } from "next";
import { LegalPage } from "@/components/ui/LegalPage";
import { legal } from "@/content/legal";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: legal.terms.title,
  description: legal.terms.description,
  path: "/terms",
});

export default function TermsPage() {
  return <LegalPage doc={legal.terms} path="/terms" />;
}
