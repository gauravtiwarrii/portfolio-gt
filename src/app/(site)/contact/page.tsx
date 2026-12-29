import type { Metadata } from "next";
import { Contact } from "@/components/sections/Contact";
import { JsonLd } from "@/components/ui/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, graph, personSchema } from "@/lib/schema";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description:
    "Get in touch with Gaurav Tiwari about internships, full-time roles, freelance projects or collaborations in software, data and AI engineering.",
  path: "/contact",
});

export const revalidate = 3600;

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={graph(personSchema(), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]))}
      />
      <Contact as="h1" />
    </>
  );
}
