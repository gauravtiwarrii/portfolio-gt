import type { CaseStudy } from "@/types";
import { briefs } from "./briefs";
import { investiq } from "./investiq";
import { medsarthi } from "./medsarthi";
import { pylake } from "./pylake";
import { raew } from "./raew";

const caseStudies: readonly CaseStudy[] = [pylake, medsarthi, raew, investiq, ...briefs];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((study) => study.slug === slug);
}

export { caseStudies };
