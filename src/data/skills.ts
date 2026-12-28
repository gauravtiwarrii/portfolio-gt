import type { SkillCategory, SkillTier } from "@/types";

/**
 * Tiers are based on evidence, not self-rating:
 *   core      used heavily in shipped work
 *   working   used to build at least one project
 *   explored  studied or tried, with no public project behind it yet
 *
 * `projects` drives the lineage view, so a technology can always be traced to
 * the work it was used in.
 */
export const tierLabels: Record<SkillTier, { label: string; description: string }> = {
  core: { label: "Core", description: "Used heavily in work I have shipped" },
  working: { label: "Working", description: "Used to build at least one project" },
  explored: { label: "Explored", description: "Studied or tried, no public project yet" },
};

export const skillCategories: readonly SkillCategory[] = [
  {
    id: "programming",
    name: "Programming",
    skills: [
      {
        name: "Python",
        tier: "core",
        icon: "python",
        projects: ["pylake", "distributed-web-crawler", "flight-delay-prediction", "retail-analytics-dashboard", "cpu-scheduler"],
      },
      {
        name: "TypeScript",
        tier: "core",
        icon: "typescript",
        projects: ["pylake", "investiq", "splitsmart", "raew", "medsarthi"],
      },
      {
        name: "SQL",
        tier: "core",
        projects: ["pylake", "splitsmart", "flight-data-warehouse", "flight-delay-prediction"],
      },
      { name: "JavaScript", tier: "core", icon: "javascript", projects: ["chatpulse", "gate-da"] },
      { name: "Java", tier: "working", icon: "openjdk", projects: ["gymos"] },
      { name: "C++", tier: "explored", icon: "cplusplus", projects: [], note: "Data structures and algorithms" },
      { name: "Scala", tier: "explored", icon: "scala", projects: [] },
      { name: "Bash", tier: "explored", icon: "gnubash", projects: [] },
    ],
  },
  {
    id: "data-engineering",
    name: "Data engineering",
    skills: [
      { name: "DuckDB", tier: "core", icon: "duckdb", projects: ["pylake"], note: "PyLake's query engine" },
      { name: "Polars", tier: "core", icon: "polars", projects: ["pylake"] },
      { name: "Parquet", tier: "core", icon: "apacheparquet", projects: ["pylake"] },
      { name: "ETL", tier: "core", projects: ["pylake", "flight-delay-prediction", "real-time-retail-data-pipeline"] },
      { name: "Data lakehouse", tier: "core", projects: ["pylake"] },
      { name: "ELT", tier: "working", projects: ["flight-data-warehouse", "pylake"] },
      { name: "Data warehousing", tier: "working", projects: ["flight-data-warehouse", "real-time-retail-data-pipeline"] },
      { name: "Apache Spark", tier: "working", icon: "apachespark", projects: ["real-time-retail-data-pipeline", "pyspark-waste-forecasting"] },
      { name: "PySpark", tier: "working", icon: "apachespark", projects: ["pyspark-waste-forecasting", "real-time-retail-data-pipeline"] },
      { name: "Apache Kafka", tier: "working", icon: "apachekafka", projects: ["real-time-retail-data-pipeline"] },
      { name: "Apache Airflow", tier: "working", icon: "apacheairflow", projects: ["real-time-retail-data-pipeline", "flight-data-warehouse"] },
      { name: "Hadoop", tier: "explored", icon: "apachehadoop", projects: [] },
      { name: "HDFS", tier: "explored", icon: "apachehadoop", projects: [] },
      { name: "Hive", tier: "explored", icon: "apachehive", projects: [] },
    ],
  },
  {
    id: "backend",
    name: "Backend",
    skills: [
      { name: "FastAPI", tier: "core", icon: "fastapi", projects: ["pylake"] },
      { name: "REST APIs", tier: "core", projects: ["pylake", "splitsmart", "flight-delay-prediction", "chatpulse"] },
      { name: "SQLAlchemy", tier: "core", projects: ["pylake"] },
      { name: "Pydantic", tier: "core", icon: "pydantic", projects: ["pylake"] },
      { name: "Node.js", tier: "core", icon: "nodedotjs", projects: ["chatpulse", "investiq", "splitsmart"] },
      { name: "Spring Boot", tier: "working", icon: "springboot", projects: ["gymos"] },
    ],
  },
  {
    id: "frontend",
    name: "Frontend",
    skills: [
      { name: "React", tier: "core", icon: "react", projects: ["pylake", "investiq", "splitsmart", "raew", "medsarthi"] },
      { name: "Next.js", tier: "core", icon: "nextdotjs", projects: ["pylake", "investiq", "splitsmart", "raew", "medsarthi", "ai-tic-tac-toe"] },
      { name: "Tailwind CSS", tier: "core", icon: "tailwindcss", projects: ["pylake", "investiq", "splitsmart", "medsarthi"] },
      { name: "HTML", tier: "core", icon: "html5", projects: ["gate-da", "chatpulse"] },
      { name: "CSS", tier: "core", icon: "css", projects: ["gate-da", "chatpulse"] },
      { name: "Motion", tier: "working", icon: "framer", projects: ["investiq"] },
    ],
  },
  {
    id: "databases",
    name: "Databases",
    skills: [
      { name: "PostgreSQL", tier: "core", icon: "postgresql", projects: ["pylake", "splitsmart", "flight-delay-prediction"] },
      { name: "SQLite", tier: "working", icon: "sqlite", projects: ["pylake", "flight-delay-prediction"] },
      { name: "MongoDB", tier: "working", icon: "mongodb", projects: ["chatpulse", "distributed-web-crawler"] },
      { name: "Redis", tier: "working", icon: "redis", projects: ["distributed-web-crawler", "investiq"] },
      { name: "Supabase", tier: "working", icon: "supabase", projects: ["investiq", "medsarthi"] },
      { name: "MySQL", tier: "working", projects: ["gymos"] },
      { name: "Cassandra", tier: "explored", icon: "apachecassandra", projects: [] },
      { name: "HBase", tier: "explored", icon: "apachehbase", projects: [] },
    ],
  },
  {
    id: "ai",
    name: "AI and machine learning",
    skills: [
      { name: "LLM integration", tier: "core", projects: ["pylake", "investiq", "nl-database-agent"] },
      { name: "Pandas", tier: "core", icon: "pandas", projects: ["flight-delay-prediction", "retail-analytics-dashboard"] },
      { name: "LangGraph", tier: "working", icon: "langgraph", projects: ["investiq"] },
      { name: "LangChain", tier: "working", icon: "langchain", projects: ["investiq"] },
      { name: "Generative AI", tier: "working", projects: ["investiq", "pylake"] },
      { name: "NumPy", tier: "working", icon: "numpy", projects: ["flight-delay-prediction"] },
      { name: "Scikit-learn", tier: "working", icon: "scikitlearn", projects: ["flight-delay-prediction"] },
      { name: "PyTorch", tier: "explored", icon: "pytorch", projects: [] },
      { name: "TensorFlow", tier: "explored", icon: "tensorflow", projects: [] },
      { name: "Pinecone", tier: "explored", projects: [] },
    ],
  },
  {
    id: "cloud",
    name: "Cloud and DevOps",
    skills: [
      { name: "Docker", tier: "core", icon: "docker", projects: ["pylake", "distributed-web-crawler"] },
      { name: "Git", tier: "core", icon: "git", projects: ["pylake", "investiq", "splitsmart", "chatpulse"] },
      { name: "Vercel", tier: "core", icon: "vercel", projects: ["pylake", "raew", "investiq", "splitsmart", "gate-da"] },
      { name: "GitHub Actions", tier: "working", icon: "githubactions", projects: ["pylake"] },
      { name: "CI/CD", tier: "working", projects: ["pylake"] },
      { name: "Linux", tier: "working", icon: "linux", projects: ["pylake"], note: "Container runtime and workers" },
      { name: "Amazon S3", tier: "working", projects: ["real-time-retail-data-pipeline"] },
      { name: "Amazon Redshift", tier: "working", projects: ["real-time-retail-data-pipeline"] },
      { name: "AWS", tier: "explored", projects: [] },
    ],
  },
  {
    id: "analytics",
    name: "Analytics",
    skills: [
      { name: "Plotly", tier: "working", icon: "plotly", projects: ["retail-analytics-dashboard"] },
      { name: "Dash", tier: "working", icon: "plotly", projects: ["retail-analytics-dashboard"] },
      { name: "Tableau", tier: "working", projects: ["flight-data-warehouse"] },
      { name: "Excel", tier: "working", projects: ["airline-satisfaction-dashboard"] },
      { name: "Power BI", tier: "explored", projects: [] },
    ],
  },
];

export const allSkills = skillCategories.flatMap((category) =>
  category.skills.map((skill) => ({ ...skill, category: category.name })),
);

export const coreSkills = allSkills.filter((skill) => skill.tier === "core");
