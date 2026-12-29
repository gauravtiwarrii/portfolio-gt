import type { Metadata } from "next";
import { About } from "@/components/sections/About";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { JsonLd } from "@/components/ui/JsonLd";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, graph, personSchema } from "@/lib/schema";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "Gaurav Tiwari is a Data Engineer and Full-Stack Developer studying Computer Science at Lovely Professional University, specializing in Big Data Analytics.",
  path: "/about",
  type: "profile",
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={graph(personSchema(), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "About", path: "/about" }]))}
      />
      <About as="h1" />
      <Experience />
      <Education />
    </>
  );
}
