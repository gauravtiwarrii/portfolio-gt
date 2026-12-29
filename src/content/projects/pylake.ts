import type { CaseStudy } from "@/types";

export const pylake: CaseStudy = {
  slug: "pylake",
  overview: [
    "PyLake is a data platform in one workspace. You upload a file, refine it through Bronze, Silver and Gold layers, query it with SQL, and put the steps on a schedule. A catalog records where every table came from.",
    "AI is optional and never in charge. The copilot can draft SQL and plan pipelines, but a person reviews and approves anything that changes data. With no AI provider configured, every feature still works by hand.",
  ],
  problem: [
    "Going from a raw file to a useful query usually means stitching tools together: storage, a transformation engine, an orchestrator, a catalog, a SQL client and some form of access control. Each one has its own setup and its own idea of what a table is.",
    "I wanted the whole path, from a raw file to a trusted table, in one place that a single person could run, without hiding the engineering underneath.",
  ],
  role: {
    title: "Creator and developer",
    points: [
      "Designed and built the product end to end: data model, API, worker, frontend and desktop preview",
      "Wrote the architecture, security and operations documentation in the repository",
      "Set up continuous integration for the backend, migrations, frontend and desktop app",
    ],
  },
  challenges: [
    {
      title: "Letting people write SQL without handing them the server",
      body: "DuckDB can read local files, call the network and load extensions from inside a query. A query box is therefore a way into the machine unless every statement is parsed and checked first.",
    },
    {
      title: "Running jobs once, even when workers crash",
      body: "Two workers must never take the same run, and a worker that dies halfway must not strand its run forever.",
    },
    {
      title: "Saying how sure the system is",
      body: "Impact analysis and data quality scores are easy to overstate. A guess that looks like a fact is worse than no answer.",
    },
  ],
  solution: [
    "PyLake is a modular monolith with one separate process. A Next.js app talks to a FastAPI backend. Long-running work goes into a queue in PostgreSQL, and a worker picks it up from there. That keeps the moving parts few while pipelines stay durable.",
    "Data lives as files. Bronze keeps the original upload untouched. Silver and Gold are Parquet. Every change writes a new version instead of editing the old one, so rolling back means publishing an earlier version again.",
  ],
  architecture: {
    title: "How PyLake fits together",
    description:
      "The Next.js app calls a FastAPI backend. Uploads land in the Bronze layer. Pipeline runs are queued in PostgreSQL and claimed by a worker, which refines Bronze into Silver and Gold. DuckDB reads those layers for SQL queries, and the catalog records lineage. An optional AI copilot sends drafts to the backend for approval.",
    columns: [["app"], ["api", "copilot"], ["postgres", "worker"], ["bronze", "silver", "gold"], ["catalog", "duckdb"]],
    nodes: [
      {
        id: "app",
        label: "Next.js app",
        role: "Interface",
        detail:
          "SQL workspace, pipeline builder, data explorer and catalog. The hosted site signs people in with Clerk. A local install uses server-side sessions in HTTP-only cookies, with a separate CSRF token.",
        tone: "accent",
      },
      {
        id: "api",
        label: "FastAPI",
        role: "Versioned REST API",
        detail:
          "Every route is scoped to a workspace and checked against one of four roles: owner, admin, editor or viewer. Another workspace's data answers 404, not 403.",
        tone: "accent",
      },
      {
        id: "copilot",
        label: "AI copilot",
        role: "Optional, off by default",
        detail:
          "Works with any OpenAI-compatible provider, NVIDIA or a local Ollama model. It is given table metadata rather than rows, and it can only produce drafts.",
        tone: "cyan",
      },
      {
        id: "postgres",
        label: "PostgreSQL",
        role: "Metadata and job queue",
        detail:
          "Holds users, versions, runs and audit records. The queue lives here too, so a run and its state can never disagree. SQLite works for local development.",
      },
      {
        id: "worker",
        label: "Worker",
        role: "Runs pipelines",
        detail:
          "Claims a queued run, executes its steps and stores the state of each one. It sends heartbeats, retries a bounded number of times and takes over runs that another worker abandoned.",
        tone: "green",
      },
      {
        id: "bronze",
        label: "Bronze",
        role: "Raw layer",
        detail: "The uploaded file exactly as it arrived: CSV, JSON, NDJSON, Parquet or XLSX.",
        tone: "bronze",
      },
      {
        id: "silver",
        label: "Silver",
        role: "Clean layer",
        detail:
          "Typed, cleaned tables written as Snappy-compressed Parquet with Polars and PyArrow. Each change is a new, immutable version.",
        tone: "silver",
      },
      {
        id: "gold",
        label: "Gold",
        role: "Ready layer",
        detail: "Aggregated tables for dashboards, exports and questions in plain SQL.",
        tone: "gold",
      },
      {
        id: "catalog",
        label: "Catalog",
        role: "Discovery and lineage",
        detail:
          "Records what each successful run read and wrote. Lineage is never inferred from names alone.",
      },
      {
        id: "duckdb",
        label: "DuckDB",
        role: "Query engine",
        detail:
          "A fresh in-memory database per query, limited to one thread, 512 MB of memory and 1,000 returned rows. Only the tables a query names are registered.",
        tone: "accent",
      },
    ],
    edges: [
      { from: "app", to: "api" },
      { from: "copilot", to: "api", dashed: true },
      { from: "api", to: "postgres" },
      { from: "postgres", to: "worker" },
      { from: "api", to: "bronze" },
      { from: "worker", to: "silver" },
      { from: "bronze", to: "silver" },
      { from: "silver", to: "gold" },
      { from: "silver", to: "catalog" },
      { from: "gold", to: "duckdb" },
    ],
  },
  features: [
    {
      title: "Ingestion",
      body: "CSV, JSON, NDJSON, Parquet and Excel, with schema detection, row counts and previews.",
      state: "shipped",
    },
    {
      title: "Versioned tables",
      body: "Every transformation adds an immutable version. Compare versions or roll back to one.",
      state: "shipped",
    },
    {
      title: "SQL workspace",
      body: "Read-only DuckDB SQL with history, saved queries and CSV export.",
      state: "shipped",
    },
    {
      title: "Pipelines",
      body: "Source, transform, quality check, SQL and materialise steps, run on demand or by cron in any time zone.",
      state: "shipped",
    },
    {
      title: "Catalog and lineage",
      body: "Search every table, see what feeds it and what depends on it.",
      state: "shipped",
    },
    {
      title: "Trust Passport",
      body: "A quality score built from measurements. Anything that wasn't measured says so and is left out of the score.",
      state: "shipped",
    },
    {
      title: "Impact Simulator",
      body: "Preview what a renamed column or dropped table would break, with each dependency labelled recorded, parsed or only name-matched.",
      state: "experimental",
    },
    {
      title: "Autopilot",
      body: "Turns a goal into a reviewable plan. It runs only after an editor approves the exact version they previewed.",
      state: "experimental",
    },
    {
      title: "Self-healing diagnosis",
      body: "Explains why a run failed, with the evidence. Repairs stay drafts, and only a missing source can opt in to an automatic retry.",
      state: "experimental",
    },
    {
      title: "Academy and Arena",
      body: "Courses with verifiable certificates, plus 102 practice missions. Code execution for missions is switched off in production.",
      state: "preview",
    },
    {
      title: "Desktop app",
      body: "A Windows preview built with Tauri. It isn't published yet.",
      state: "preview",
    },
  ],
  decisions: [
    {
      decision: "Use the database as the queue",
      why: "Runs already need durable state in PostgreSQL. Row locking with SKIP LOCKED lets several workers share the table safely, with no broker to operate.",
      tradeoff: "A dedicated broker would handle far higher throughput. A workspace tool doesn't need it.",
    },
    {
      decision: "Parse SQL instead of filtering text",
      why: "Queries are parsed into a syntax tree and must contain exactly one SELECT or UNION. File readers, network functions and qualified table names are rejected, and a text check runs as a second layer.",
      tradeoff: "Some harmless queries are refused, for example one that uses a blocked word as a column name.",
    },
    {
      decision: "Version everything, edit nothing",
      why: "Immutable versions make rollback, comparison and lineage simple, because a version never changes after it is recorded.",
      tradeoff: "Storage grows with every change.",
    },
    {
      decision: "Tie approval to the exact plan",
      why: "Approving an Autopilot plan submits a SHA-256 hash of what was previewed. If anything in the plan changed since, the approval no longer matches.",
    },
  ],
  implementation: [
    {
      title: "Claiming a run",
      body: "The worker locks the oldest queued run and skips any row another worker already holds. The update that follows repeats the condition, so a lost race changes nothing and the worker moves on.",
      code: {
        language: "python",
        caption: "Condensed from backend/app/services/pipeline_engine.py",
        source: `run = db.query(PipelineRun).filter(
    PipelineRun.status == RunStatus.QUEUED,
    or_(PipelineRun.retry_after.is_(None), PipelineRun.retry_after <= retry_cutoff),
).with_for_update(skip_locked=True).order_by(PipelineRun.created_at.asc()).first()

result = db.query(PipelineRun).filter(
    PipelineRun.id == run.id,
    eligibility,
).update({
    PipelineRun.status: RunStatus.RUNNING,
    PipelineRun.claimed_at: claimed_at,
    PipelineRun.worker_id: worker_id,
}, synchronize_session=False)

if result != 1:
    db.rollback()
    return None`,
      },
    },
    {
      title: "Checking a query",
      body: "Validation happens on the parsed tree, before DuckDB sees the text. Table names are collected on the way, so only those tables are loaded for the query.",
      code: {
        language: "python",
        caption: "Condensed from backend/app/engines/query_validator.py",
        source: `expressions = sqlglot.parse(sql, dialect="duckdb")
if len(expressions) != 1:
    raise SQLValidationError("Exactly one SQL statement is allowed")

statement = expressions[0]
if not isinstance(statement, exp.Select) and not isinstance(statement, exp.Union):
    raise SQLValidationError("Only read-only SELECT queries are allowed")

for function in statement.find_all(exp.Func):
    name = (function.name or function.sql_name()).upper()
    if name in FORBIDDEN_TABLE_FUNCTIONS:
        raise SQLValidationError("Arbitrary file or network table functions are not allowed")`,
      },
    },
  ],
  screenshotNote: "A real screen, from a sample workspace.",
  screenshots: [
    {
      src: "/projects/pylake/overview-dark.webp",
      srcLight: "/projects/pylake/overview-light.webp",
      alt: "PyLake workspace overview with dataset, table and pipeline summaries",
      caption: "Overview: what changed in the workspace and what needs attention.",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/pylake/data-dark.webp",
      srcLight: "/projects/pylake/data-light.webp",
      alt: "Data Explorer previewing orders.csv, with 1,200 rows and nine typed columns",
      caption: "Data Explorer: an uploaded file with its schema, contents and measured quality.",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/pylake/lakehouse-dark.webp",
      srcLight: "/projects/pylake/lakehouse-light.webp",
      alt: "Lakehouse view with Gold, Silver and Bronze tables beside the version history of the orders table",
      caption: "Lakehouse: tables by layer, and how one table moved from Bronze v1 to Silver v3.",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/pylake/sql-dark.webp",
      srcLight: "/projects/pylake/sql-light.webp",
      alt: "SQL Workspace joining orders and customers, with revenue by segment in the results table",
      caption: "SQL Workspace: read-only DuckDB queries over the lakehouse tables.",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
    {
      src: "/projects/pylake/pipelines-dark.webp",
      srcLight: "/projects/pylake/pipelines-light.webp",
      alt: "Pipeline builder showing a four-step revenue pipeline, its daily schedule and recent runs",
      caption: "Pipelines: connected steps, a daily schedule and the result of every run.",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
  ],
  testing: [
    "The repository's progress log records 889 backend tests passing on the full container run in December 2026, with one opt-in live-AI test skipped, and 85 frontend tests passing.",
    "Continuous integration covers the backend, database migrations, the frontend and the Windows desktop build.",
    "On staging, the Arena worker was killed mid-job. It reclaimed the job afterwards without submitting the result twice.",
  ],
  outcomes: [
    "Live at pylake.hellogaurav.me, with the full source on GitHub.",
    "A signed-in upload, exact download and cleanup passes on the deployed staging app.",
  ],
  lessons: [
    "Read a value before you reset it. A retry path cleared the start time and then tried to measure elapsed time from it, which crashed the worker's cleanup step. The fix came with a regression test.",
    "Pick one kind of timestamp. Mixing time-zone-aware and naive datetimes produced bugs that only showed up in scheduling.",
    "Delete what you don't use. An audit found an authentication library that nothing imported, so it was removed along with the risk it carried.",
  ],
  future: [
    "Clear the remaining release gates for the student beta, including backup and restore drills",
    "Automated browser tests for the main workflows",
    "Isolated execution for Arena missions in production",
  ],
  caveat:
    "PyLake is a beta in active development. Its own release checklist isn't complete yet, so treat it as a working product to explore, not a place for production data.",
};
