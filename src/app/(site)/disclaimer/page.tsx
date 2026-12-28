import type { Metadata } from "next";
import { LegalPage } from "@/components/ui/LegalPage";
import { legal } from "@/content/legal";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: legal.disclaimer.title,
  description: legal.disclaimer.description,
  path: "/disclaimer",
});

export default function DisclaimerPage() {
  return <LegalPage doc={legal.disclaimer} path="/disclaimer" />;
}
