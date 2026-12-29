import type { Metadata } from "next";
import { LegalPage } from "@/components/ui/LegalPage";
import { legal } from "@/content/legal";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: legal.privacy.title,
  description: legal.privacy.description,
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return <LegalPage doc={legal.privacy} path="/privacy-policy" />;
}
