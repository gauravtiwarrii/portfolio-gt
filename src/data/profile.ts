/**
 * Identity, links and availability. Every page, the assistant, Engineer Mode
 * and structured data read from here, so a change lands everywhere at once.
 */

export const profile = {
  name: "Gaurav Tiwari",
  firstName: "Gaurav",
  monogram: "GT",
  role: "Data Engineer & Full-Stack Developer",
  headline: "I build intelligent systems and scalable data platforms.",
  summary:
    "I'm a Data Engineer and Full-Stack Developer who turns complex data, AI models, and product ideas into working software.",

  /** Public contact address. Also the contact form's fallback. */
  email: "igauravtiwari1096@gmail.com",

  url: (process.env.NEXT_PUBLIC_APP_URL || "https://hellogaurav.me").replace(/\/$/, ""),

  links: {
    github: "https://github.com/gauravtiwarrii",
    linkedin: "https://www.linkedin.com/in/gauravtiwarrii/",
  },
  githubUsername: "gauravtiwarrii",

  location: {
    /** Where I live right now. Change this line when I move. */
    current: "Jalandhar, Punjab, India",
    currentShort: "Jalandhar, India",
    hometown: "Jabalpur, Madhya Pradesh, India",
    timeZone: "Asia/Kolkata",
    timeZoneLabel: "IST",
  },

  availability: {
    open: true,
    label: "Available for opportunities",
    detail:
      "Open to internships, full-time roles, freelance projects and collaborations in software, data and AI engineering.",
    seeking: ["Internships", "Full-time roles", "Freelance projects", "Collaborations"],
    roles: ["Data Engineer", "Software Engineer", "AI Engineer", "Full-Stack Developer"],
  },

  /** What I'm working on now. The date next to it comes from GitHub, live. */
  currently: {
    label: "PyLake",
    description: "an AI-native data lakehouse platform",
    href: "/projects/pylake",
    repo: "pylake",
  },

  interests: [
    "Lakehouse architecture",
    "Pipeline orchestration",
    "Query engines",
    "Agent workflows",
    "Developer tools",
  ],
} as const;

export const education = {
  institution: "Lovely Professional University",
  institutionShort: "LPU",
  place: "Phagwara, Punjab",
  degree: "B.Tech in Computer Science and Engineering",
  specialization: "Big Data Analytics",
  start: "2023",
  end: "2027",
  /** Optional, for example "CGPA 8.5". Left empty, no grade is shown anywhere. */
  grade: "",
} as const;

export interface Resume {
  id: string;
  label: string;
  short: string;
  href: string;
  description: string;
}

/** Two resumes, one per track. The first is the default download. */
export const resumes: readonly Resume[] = [
  {
    id: "data",
    label: "Data Engineer resume",
    short: "Data Engineer",
    href: "/resume-data-engineer.pdf",
    description: "Pipelines, warehousing and streaming",
  },
  {
    id: "software",
    label: "Software Engineer resume",
    short: "Software Engineer",
    href: "/resume.pdf",
    description: "Full-stack, product and systems work",
  },
];

/** What the file is called once someone has saved it. */
export const resumeFileName = (resume: Resume) =>
  `${profile.name} ${resume.short} Resume`.replace(/\s+/g, "-") + ".pdf";

/** How I work. Carried over from the previous version of this site. */
export const principles = [
  {
    title: "Systems first",
    body: "Understand the architecture before writing the implementation.",
  },
  {
    title: "Reliability by design",
    body: "Retries, validation, idempotency, observability and failure recovery should be intentional.",
  },
  {
    title: "Security is a feature",
    body: "Protect data at the architecture level rather than adding security as an afterthought.",
  },
  {
    title: "Ship, measure, improve",
    body: "Build real systems, evaluate their behaviour and iterate based on evidence.",
  },
] as const;

/**
 * The About text. Marked phrases open a margin note with the evidence behind
 * them, so every claim in the bio is one click from proof.
 */
export type BioSegment = string | { text: string; proof: string; project: string };

export const bio: readonly (readonly BioSegment[])[] = [
  [
    "I'm Gaurav Tiwari, a Computer Science student specializing in Big Data Analytics at Lovely Professional University.",
  ],
  [
    "I enjoy building systems that bring together data engineering, artificial intelligence, and modern software development.",
  ],
  [
    "My work ranges from developing ",
    {
      text: "data lakehouse platforms",
      proof:
        "PyLake: versioned Bronze, Silver and Gold tables, a DuckDB SQL workspace and scheduled pipelines, all in a public repository.",
      project: "pylake",
    },
    " and ",
    {
      text: "AI-powered applications",
      proof:
        "InvestIQ: a five-node LangGraph workflow where a reviewer agent can send a thesis back for revision.",
      project: "investiq",
    },
    " to building production websites for ",
    {
      text: "real businesses",
      proof:
        "RAEW, an agricultural machinery manufacturer, and MedSarthi, a healthcare coordination service. Both are live.",
      project: "raew",
    },
    ".",
  ],
  [
    "I particularly enjoy taking a product from an initial idea through architecture, development, deployment, and continuous improvement.",
  ],
];

/** Portfolio URL without protocol, for display. */
export const displayDomain = profile.url.replace(/^https?:\/\//, "");
