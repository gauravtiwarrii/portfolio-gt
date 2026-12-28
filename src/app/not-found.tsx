import type { Metadata } from "next";
import SiteLayout from "./(site)/layout";
import { NotFoundView } from "@/components/ui/NotFoundView";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** Addresses outside every route group still get the full site around them. */
export default function RootNotFound() {
  return (
    <SiteLayout>
      <NotFoundView />
    </SiteLayout>
  );
}
