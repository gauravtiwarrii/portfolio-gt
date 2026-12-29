import type { ExperienceEntry, Milestone } from "@/types";

/**
 * Work history. Everything in this list is public: it feeds the timeline, the
 * assistant, Engineer Mode and the recruiter summary. This file is also shipped
 * to browsers and stored in a public repository, so keep a job out of it until
 * its title, dates and responsibilities are confirmed.
 */
export const experience: readonly ExperienceEntry[] = [
  {
    id: "raew",
    organization: "Raj Agro Engineering Works",
    short: "RAEW",
    url: "https://raew.in",
    location: "Mirzapur, Uttar Pradesh",
    about: "Agricultural machinery manufacturer",
    roles: [
      {
        title: "Full-Stack Developer & IT Systems Lead",
        start: "2026-04",
        end: "2026-09",
        responsibilities: [
          "Developed and maintained business web applications.",
          "Implemented product management and enquiry workflows.",
          "Worked on APIs and database integration.",
          "Managed hosting and technical operations.",
          "Supported internal IT systems and automation.",
        ],
        technologies: ["Next.js", "TypeScript", "Clerk", "REST APIs", "Vercel"],
        contributions: [
          "The company's public site and product catalogue, live at raew.in",
          "Quotation requests and WhatsApp enquiries",
          "Online verification for internship certificates",
        ],
        projects: ["raew"],
      },
      {
        title: "Operations Management Intern",
        start: "2026-06",
        end: "2026-07",
        responsibilities: [],
        technologies: [],
        projects: [],
        // Add the RAEW certificate link here once you have the certificate ID:
        // certificate: { label: "Verify certificate", href: "https://raew.in/verify-certificate" },
      },
    ],
  },
];

/**
 * Dated events that sit alongside the roles. Dates come from the résumés, the
 * certificates or the first public commit.
 */
export const milestones: readonly Milestone[] = [
  {
    date: "2026-11",
    title: "Started PyLake",
    detail: "First public commit of the lakehouse platform.",
    href: "/projects/pylake",
    kind: "project",
  },
  {
    date: "2026-06",
    title: "Built InvestIQ and SplitSmart",
    detail: "Two complete take-home projects, both still live.",
    href: "/projects/investiq",
    kind: "project",
  },
  {
    date: "2026-03",
    title: "Went deep on data systems",
    detail: "Flight-delay pipeline, streaming retail pipeline and a distributed crawler.",
    href: "/projects",
    kind: "project",
  },
  {
    date: "2025-11",
    title: "NPTEL Cloud Computing",
    detail: "Twelve-week course from IIT Kharagpur.",
    href: "#education",
    kind: "certification",
  },
  {
    date: "2025-08",
    title: "Oracle Cloud Data Science Professional",
    detail: "Oracle Cloud Infrastructure 2025 certification.",
    href: "#education",
    kind: "certification",
  },
  {
    date: "2023-08",
    title: "Began B.Tech at LPU",
    detail: "Computer Science and Engineering, Big Data Analytics.",
    href: "#education",
    kind: "education",
  },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-04" becomes "Apr 2026". Returns an empty string for missing dates. */
export function formatMonth(value: string): string {
  const [year, month] = value.split("-");
  if (!year) return "";
  const index = Number(month) - 1;
  return MONTHS[index] ? `${MONTHS[index]} ${year}` : year;
}

export function formatRange(start: string, end: string): string {
  return [formatMonth(start), end ? formatMonth(end) : "Present"].filter(Boolean).join(" – ");
}
