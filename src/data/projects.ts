import type { Project } from "@/types";

/**
 * Project catalogue. Facts come from the public repositories, the two résumés
 * and the live sites. A link appears only if it resolved when I last checked
 * (December 2026). Projects without a public repository say so instead.
 */
export const projects: readonly Project[] = [
  {
    slug: "pylake",
    name: "PyLake",
    tagline: "AI-native data engineering and lakehouse platform",
    summary:
      "One workspace for the whole data job: ingest a file, refine it through Bronze, Silver and Gold, query it with DuckDB and put the steps on a schedule. An optional AI copilot drafts SQL and pipelines, and a person approves them.",
    categories: ["Data Engineering", "Artificial Intelligence", "Full Stack", "Open Source"],
    period: "Nov 2026 – present",
    sortKey: "2026-12",
    status: { label: "Beta, in active development", tone: "beta" },
    stack: [
      "Python",
      "FastAPI",
      "Next.js",
      "TypeScript",
      "PostgreSQL",
      "DuckDB",
      "Polars",
      "SQLAlchemy",
      "Parquet",
      "Docker",
      "MinIO",
      "Tauri",
    ],
    links: {
      live: "https://pylake.hellogaurav.me",
      source: "https://github.com/gauravtiwarrii/pylake",
    },
    origin: "My own product",
    featured: 1,
    caseStudy: "full",
  },
  {
    slug: "medsarthi",
    name: "MedSarthi",
    tagline: "Healthcare coordination for patients and families in India",
    summary:
      "A website that helps patients find hospitals by city or treatment and request an appointment. A six-step form asks for consent before anything is sent, and WhatsApp is always one tap away.",
    categories: ["Client Work", "Full Stack"],
    sortKey: "2026-11",
    status: { label: "Live", tone: "live" },
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase"],
    links: { live: "https://medsarthihealthcare.com/" },
    origin: "Freelance client project",
    featured: 2,
    caseStudy: "full",
  },
  {
    slug: "raew",
    name: "RAEW",
    fullName: "Raj Agro Engineering Works",
    tagline: "Business platform for an agricultural machinery manufacturer",
    summary:
      "The public site and back office for a machinery maker: a product catalogue with full specifications, quotation requests, WhatsApp enquiries, internship certificate verification and a staff-only admin.",
    categories: ["Client Work", "Full Stack"],
    period: "2026",
    sortKey: "2026-09",
    status: { label: "Live", tone: "live" },
    stack: ["Next.js", "TypeScript", "Clerk", "Vercel"],
    links: { live: "https://raew.in" },
    origin: "Built in my role at the company",
    featured: 3,
    caseStudy: "full",
  },
  {
    slug: "investiq",
    name: "InvestIQ",
    tagline: "Multi-agent equity research with a reviewer in the loop",
    summary:
      "Type a company name and a LangGraph workflow gathers live sources, runs five analyses in parallel, drafts a thesis and hands it to a reviewer agent that can send it back. Progress streams to the page as it happens.",
    categories: ["Artificial Intelligence", "Full Stack", "Open Source"],
    period: "Jun 2026",
    sortKey: "2026-06",
    status: { label: "Live", tone: "live" },
    stack: ["Next.js", "TypeScript", "LangGraph", "LangChain", "Supabase", "Redis", "Zod"],
    links: {
      live: "https://inside-iim-nine.vercel.app/",
      source: "https://github.com/gauravtiwarrii/InsideIIM",
    },
    origin: "Take-home project for an AI engineering internship application",
    featured: 4,
    caseStudy: "full",
  },
  {
    slug: "splitsmart",
    name: "SplitSmart",
    tagline: "Shared-expense settlement with an auditable ledger",
    summary:
      "Splits group expenses across people who join and leave over time. Membership is a timeline, imports pass sixteen checks before anything is written, and every change lands in an audit log.",
    categories: ["Full Stack", "Open Source"],
    period: "Jun 2026",
    sortKey: "2026-06",
    status: { label: "Live", tone: "live" },
    stack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL", "NextAuth", "Tailwind CSS"],
    links: {
      live: "https://assignment-cyan-five.vercel.app/",
      source: "https://github.com/gauravtiwarrii/splitsmart",
    },
    origin: "Take-home assignment",
    caseStudy: "brief",
  },
  {
    slug: "chatpulse",
    name: "ChatPulse",
    tagline: "Encrypted chat with keys that stay in the browser",
    summary:
      "Real-time messaging with key pairs generated in the browser. Each message gets its own AES-GCM key, wrapped with the recipient's RSA public key, and the server passes ciphertext along.",
    categories: ["Full Stack", "Open Source"],
    period: "Mar 2026",
    sortKey: "2026-03",
    status: { label: "Source available", tone: "archived" },
    stack: ["Node.js", "Express", "Socket.IO", "MongoDB", "Web Crypto API", "IndexedDB"],
    links: { source: "https://github.com/gauravtiwarrii/Real-Time-Chat-Application" },
    caseStudy: "brief",
  },
  {
    slug: "distributed-web-crawler",
    name: "Distributed Web Crawler",
    tagline: "Five workers sharing one Redis frontier, politely",
    summary:
      "A multi-worker crawler that keeps its queue, visited set and rate limits in Redis so workers never repeat a page or hammer a host. Pages are parsed into MongoDB, with a Streamlit view of the queue.",
    categories: ["Data Engineering", "Open Source"],
    period: "Mar – May 2026",
    sortKey: "2026-05",
    status: { label: "Source available", tone: "archived" },
    stack: ["Python", "Redis", "MongoDB", "BeautifulSoup", "Docker", "Streamlit"],
    links: { source: "https://github.com/gauravtiwarrii/Distributed-Web-Crawler" },
    caseStudy: "brief",
  },
  {
    slug: "flight-delay-prediction",
    name: "Flight Delay Data Pipeline",
    tagline: "Six stages from raw rows to a served model",
    summary:
      "A batch pipeline that generates, cleans, models and serves flight-delay predictions, with flags to reuse earlier stages. The 100,000-row dataset is synthetic, so its score describes the model, not real airlines.",
    categories: ["Data Engineering", "Machine Learning"],
    period: "Mar 2026",
    sortKey: "2026-03",
    status: { label: "Demo page live", tone: "live" },
    stack: ["Python", "Pandas", "PostgreSQL", "Scikit-learn", "XGBoost", "Flask", "Streamlit"],
    links: { live: "https://gauravtiwarrii.github.io/Flight-Delay-Prediction-System/" },
    caseStudy: "brief",
  },
  {
    slug: "real-time-retail-data-pipeline",
    name: "Real-Time Retail Data Pipeline",
    tagline: "Streaming ingestion with a staging layer you can replay",
    summary:
      "Retail transactions flow through Kafka into Spark Structured Streaming, land in S3 and load into Redshift under Airflow. Staging first means a failed load replays from files instead of re-reading the stream.",
    categories: ["Data Engineering"],
    period: "Mar 2026",
    sortKey: "2026-03",
    status: { label: "Source not public", tone: "private" },
    stack: ["Apache Kafka", "Spark", "Airflow", "Amazon S3", "Amazon Redshift", "Python"],
    links: {},
    caseStudy: "brief",
  },
  {
    slug: "gate-da",
    name: "GATE DA Preparation Platform",
    tagline: "Practice, mocks and past papers for the GATE Data Science exam",
    summary:
      "A static study app with 195 past-paper questions from 2024 to 2026, 76 authored practice questions, a seeded mock-test engine and scoring that follows the exam's own rules. Progress stays in the browser.",
    categories: ["Full Stack", "Open Source"],
    period: "Sep – Oct 2026",
    sortKey: "2026-10",
    status: { label: "Live", tone: "live" },
    stack: ["JavaScript", "HTML", "CSS", "Python", "Vercel"],
    links: {
      live: "https://gate-ml.vercel.app",
      source: "https://github.com/gauravtiwarrii/gate-ml",
    },
  },
  {
    slug: "nl-database-agent",
    name: "Natural Language Database Query Agent",
    tagline: "Ask a database a question in plain English",
    summary: "An agent that turns a plain-language question into a SQL query against a database.",
    categories: ["Artificial Intelligence", "Data Engineering"],
    sortKey: "2026-02",
    status: { label: "Source not public", tone: "private" },
    stack: ["Python", "SQL", "LLM"],
    links: {},
  },
  {
    slug: "pyspark-waste-forecasting",
    name: "PySpark Waste Generation Forecasting",
    tagline: "Forecasting waste volumes with distributed processing",
    summary: "A forecasting project for waste generation, with the data processing done in PySpark.",
    categories: ["Machine Learning", "Data Engineering"],
    sortKey: "2026-01",
    status: { label: "Source not public", tone: "private" },
    stack: ["PySpark", "Python"],
    links: {},
  },
  {
    slug: "flight-data-warehouse",
    name: "Flight Analytics Data Warehouse",
    tagline: "A star schema at one row per flight leg",
    summary:
      "A Snowflake warehouse over flight-operations and passenger data. dbt models move raw loads through staging to marts, Airflow schedules them and Tableau reads the result.",
    categories: ["Data Engineering", "Analytics"],
    period: "Mar 2026",
    sortKey: "2026-03",
    status: { label: "Source not public", tone: "private" },
    stack: ["Snowflake", "dbt", "Airflow", "SQL", "Python", "Tableau"],
    links: {},
  },
  {
    slug: "gymos",
    name: "GymOS",
    tagline: "Gym management in Java, with hand-written data structures",
    summary:
      "A Spring Boot 3 backend with JWT security and a JavaFX client. Member search, waitlists and leaderboards run on data structures written from scratch: an AVL tree, a trie, heaps and a graph.",
    categories: ["Full Stack", "Open Source"],
    period: "Aug 2026",
    sortKey: "2026-08",
    status: { label: "Source available", tone: "archived" },
    stack: ["Java", "Spring Boot", "MySQL", "JavaFX"],
    links: { source: "https://github.com/gauravtiwarrii/GymOS" },
  },
  {
    slug: "cpu-scheduler",
    name: "CPU Scheduling Simulator",
    tagline: "Seven scheduling algorithms with animated Gantt charts",
    summary:
      "A desktop simulator for FCFS, SJF, SRTF, Round Robin, both priority variants and an adaptive scheduler, with side-by-side metrics. I wrote the algorithms in a team of three.",
    categories: ["Open Source"],
    period: "Mar 2025",
    sortKey: "2025-03",
    status: { label: "Source available", tone: "archived" },
    stack: ["Python", "Tkinter", "Matplotlib"],
    links: { source: "https://github.com/gauravtiwarrii/cpu-scheduler-simulator" },
    origin: "Coursework, team of three",
  },
  {
    slug: "retail-analytics-dashboard",
    name: "Retail Analytics Dashboard",
    tagline: "Six views over the UCI Online Retail II dataset",
    summary:
      "A Dash app covering customers, revenue trends, RFM segments, seasonality, returns and correlations for an online retailer's transactions.",
    categories: ["Analytics", "Open Source"],
    period: "Apr 2025",
    sortKey: "2025-04",
    status: { label: "Source available", tone: "archived" },
    stack: ["Python", "Dash", "Plotly", "Pandas"],
    links: { source: "https://github.com/gauravtiwarrii/Python-Project" },
  },
  {
    slug: "airline-satisfaction-dashboard",
    name: "Airline Satisfaction Dashboard",
    tagline: "What drives airline passenger satisfaction",
    summary: "An analytics dashboard exploring airline passenger satisfaction data.",
    categories: ["Analytics"],
    sortKey: "2025-04",
    status: { label: "Source not public", tone: "private" },
    stack: ["Excel"],
    links: {},
  },
  {
    slug: "watch-together",
    name: "Watch Together",
    tagline: "Shared video watching for people in different places",
    summary: "A web application for watching video together, in sync, from different places.",
    categories: ["Full Stack"],
    sortKey: "2025-08",
    status: { label: "Source not public", tone: "private" },
    stack: ["JavaScript"],
    links: {},
  },
  {
    slug: "ai-tic-tac-toe",
    name: "AI Tic Tac Toe",
    tagline: "An opponent that plays perfectly, and explains how",
    summary:
      "Tic-tac-toe against a pure minimax opponent, with a page that walks through how the algorithm chooses its move. Built for a data structures course.",
    categories: ["Artificial Intelligence", "Open Source"],
    period: "Jul 2025",
    sortKey: "2025-07",
    status: { label: "Source available", tone: "archived" },
    stack: ["Next.js", "TypeScript"],
    links: { source: "https://github.com/gauravtiwarrii/Tic-Tac-Toe-AI" },
    origin: "Coursework",
  },
];

export const featuredProjects = projects
  .filter((project) => project.featured)
  .sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));

export const caseStudyProjects = projects.filter((project) => project.caseStudy);

/** Everything outside the four showcases, newest first. */
export const archiveProjects = projects
  .filter((project) => !project.featured)
  .toSorted((a, b) => b.sortKey.localeCompare(a.sortKey));

export const allProjectsByDate = projects.toSorted(
  (a, b) => (a.featured ?? 99) - (b.featured ?? 99) || b.sortKey.localeCompare(a.sortKey),
);

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
