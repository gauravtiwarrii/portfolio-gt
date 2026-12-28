import type { Certification } from "@/types";

/**
 * Certifications shown on the site. Add one only when a certificate or a resume
 * entry backs it up, and include `verifyUrl` when the issuer offers a link.
 * Everything in this file is public.
 */
export const certifications: readonly Certification[] = [
  {
    name: "Oracle Cloud Infrastructure 2025 Certified Data Science Professional",
    issuer: "Oracle",
    date: "2025-08",
  },
  {
    name: "Cloud Computing",
    issuer: "NPTEL, IIT Kharagpur",
    date: "2025-11",
    detail: "Twelve-week course with a proctored exam",
    verifyUrl:
      "https://archive.nptel.ac.in/content/noc/NOC25/SEM2/Ecertificates/106/noc25-cs107/Course/NPTEL25CS107S145870128310531614.pdf",
  },
  {
    name: "CodeQuest DSA Summer Bootcamp",
    issuer: "CodeQuest",
    date: "2025-06",
    detail: "Over 100 problems across arrays, graphs and dynamic programming",
  },
];
