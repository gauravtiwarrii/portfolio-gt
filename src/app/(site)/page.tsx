import type { Metadata } from "next";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Floors } from "@/components/sections/Floors";
import { GitHub } from "@/components/sections/GitHub";
import { Hero } from "@/components/sections/Hero";
import { Skills } from "@/components/sections/Skills";
import { Work } from "@/components/sections/Work";
import { Writing } from "@/components/sections/Writing";
import { JsonLd } from "@/components/ui/JsonLd";
import { Voyage } from "@/components/voyage/Voyage";
import { pageMetadata } from "@/lib/metadata";
import { graph, personSchema, websiteSchema } from "@/lib/schema";
import { site } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: site.title,
  absoluteTitle: true,
  description: site.description,
  path: "/",
  type: "profile",
});

export default function HomePage() {
  return (
    <>
      <JsonLd data={graph(personSchema(), websiteSchema())} />
      <Voyage>
        <Hero />
        <Floors />
      </Voyage>
      <About />
      <Work />
      <Experience />
      <Skills />
      <GitHub />
      <Education />
      <Writing />
      <Contact />
    </>
  );
}
