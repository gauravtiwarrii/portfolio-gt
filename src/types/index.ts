export const PROJECT_CATEGORIES = [
  "Data Engineering",
  "Artificial Intelligence",
  "Full Stack",
  "Machine Learning",
  "Analytics",
  "Client Work",
  "Open Source",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type StatusTone = "live" | "beta" | "archived" | "private";

export interface Project {
  slug: string;
  name: string;
  /** The formal name, when the short one is an acronym. */
  fullName?: string;
  /** One line. Used in lists, search results and metadata. */
  tagline: string;
  /** Two or three sentences. */
  summary: string;
  categories: readonly ProjectCategory[];
  /** Human-readable period. Omitted when I can't date it from evidence. */
  period?: string;
  /** YYYY-MM, for ordering only. */
  sortKey: string;
  status: { label: string; tone: StatusTone };
  stack: readonly string[];
  links: { live?: string; source?: string };
  /** How the project came about: product, client work, take-home, coursework. */
  origin?: string;
  /** 1 to 4 for the homepage showcase. */
  featured?: number;
  /** "full" has every case-study section, "brief" has a shorter page. */
  caseStudy?: "full" | "brief";
}

export interface DiagramNode {
  id: string;
  label: string;
  /** What this part is responsible for. */
  role: string;
  /** Shown when the node is selected. */
  detail: string;
  tone?: "neutral" | "accent" | "cyan" | "bronze" | "silver" | "gold" | "green";
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  /** Draws the edge as a loop back to an earlier column. */
  back?: boolean;
  dashed?: boolean;
}

export interface Diagram {
  title: string;
  /** Read by screen readers in place of the drawing. */
  description: string;
  /** Node ids per column, left to right. Stacked top to bottom on phones. */
  columns: readonly (readonly string[])[];
  nodes: readonly DiagramNode[];
  edges: readonly DiagramEdge[];
}

export interface Screenshot {
  src: string;
  /** Alternate file for the light theme, when the product has one. */
  srcLight?: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  frame?: "browser" | "phone";
}

export interface FeatureItem {
  title: string;
  body: string;
  state?: "shipped" | "experimental" | "preview";
}

export interface CaseStudy {
  slug: string;
  overview: readonly string[];
  problem: readonly string[];
  role: { title: string; points: readonly string[] };
  challenges?: readonly { title: string; body: string }[];
  solution: readonly string[];
  architecture: Diagram;
  features: readonly FeatureItem[];
  decisions?: readonly { decision: string; why: string; tradeoff?: string }[];
  implementation?: readonly {
    title: string;
    body: string;
    code?: { language: string; source: string; caption: string };
  }[];
  screenshots?: readonly Screenshot[];
  /** One real page from top to bottom. Its frame on the home page scrolls through it. */
  walkthrough?: Screenshot;
  /** Added after every caption, to say where the data on the screens comes from. */
  screenshotNote?: string;
  testing?: readonly string[];
  /** Only what can be checked: a live URL, a repo, a recorded test run. */
  outcomes: readonly string[];
  lessons?: readonly string[];
  future?: readonly string[];
  /** Plain statement of what isn't finished or isn't public. */
  caveat?: string;
}

export interface ExperienceRole {
  title: string;
  /** YYYY-MM */
  start: string;
  end: string;
  responsibilities: readonly string[];
  technologies: readonly string[];
  contributions?: readonly string[];
  projects?: readonly string[];
  certificate?: { label: string; href: string };
}

export interface ExperienceEntry {
  id: string;
  organization: string;
  short: string;
  url?: string;
  location?: string;
  about?: string;
  roles: readonly ExperienceRole[];
}

export interface Milestone {
  date: string;
  title: string;
  detail: string;
  href?: string;
  kind: "project" | "certification" | "education";
}

export type SkillTier = "core" | "working" | "explored";

export interface Skill {
  name: string;
  tier: SkillTier;
  /** Key in the icon registry. Falls back to a monogram when absent. */
  icon?: string;
  /** Project slugs where I used it. */
  projects: readonly string[];
  note?: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  skills: readonly Skill[];
}

export interface Certification {
  name: string;
  issuer: string;
  /** YYYY-MM */
  date?: string;
  detail?: string;
  verifyUrl?: string;
}
