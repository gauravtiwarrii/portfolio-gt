import type { CaseStudy } from "@/types";

/** Shorter write-ups for projects outside the four showcases. */
export const briefs: readonly CaseStudy[] = [
  {
    slug: "splitsmart",
    overview: [
      "SplitSmart settles shared expenses for groups that change over time. It was a take-home assignment built around one messy spreadsheet: mixed date formats, two currencies, duplicate rows, and people who joined or left halfway through.",
    ],
    problem: [
      "Most splitting tools assume a fixed group and clean data. Here, someone who moved in during April should not owe money for March, and a dollar should not quietly become a rupee.",
    ],
    role: { title: "Sole developer", points: ["Data model, import pipeline, balance engine, API and interface"] },
    solution: [
      "Membership is stored as a timeline, with dates for joining and leaving. An import runs in stages: parse, check, review, then write. Sixteen checks look for problems such as duplicates, missing payers and settlements entered as expenses, and nothing reaches the database until a person has reviewed them.",
      "Every balance can be traced back to the expenses behind it.",
    ],
    architecture: {
      title: "Import first, then settle",
      description:
        "A CSV is parsed and checked for sixteen kinds of anomaly. A person reviews the findings before anything is written to PostgreSQL. The balance engine then calculates who owes whom, and every change is recorded in the audit log.",
      columns: [["csv"], ["detect"], ["review"], ["postgres"], ["balance", "audit"]],
      nodes: [
        { id: "csv", label: "CSV import", role: "Messy input", detail: "Normalises dates, currencies and split keywords while parsing." },
        { id: "detect", label: "16 checks", role: "Anomaly detection", detail: "Duplicates, negative or zero amounts, missing payers, invalid splits, unknown members, and expenses dated outside someone's membership.", tone: "accent" },
        { id: "review", label: "Review", role: "A person decides", detail: "Each finding is shown with a suggested fix. Nothing is written until it is confirmed.", tone: "cyan" },
        { id: "postgres", label: "PostgreSQL", role: "Ten Prisma models", detail: "Keeps the original amount and currency next to the converted amount." },
        { id: "balance", label: "Balance engine", role: "Who pays whom", detail: "Matches the largest debtor with the largest creditor until everyone is settled.", tone: "gold" },
        { id: "audit", label: "Audit log", role: "What changed", detail: "Records each change so a balance can be explained later." },
      ],
      edges: [
        { from: "csv", to: "detect" },
        { from: "detect", to: "review" },
        { from: "review", to: "postgres" },
        { from: "postgres", to: "balance" },
        { from: "postgres", to: "audit" },
      ],
    },
    features: [
      { title: "Four ways to split", body: "Equal, exact amounts, percentages and shares." },
      { title: "Membership timeline", body: "People only owe for the time they were part of the group." },
      { title: "Two currencies", body: "Rupees and dollars, with the original amount always kept." },
      { title: "Settlement plan", body: "At most one payment fewer than there are people." },
    ],
    decisions: [
      {
        decision: "Review before write",
        why: "A one-step import of real data either fails or corrupts the database. Staging it lets a person catch what rules can't.",
      },
    ],
    outcomes: ["Live, with the full source and written design decisions on GitHub."],
  },
  {
    slug: "chatpulse",
    overview: [
      "ChatPulse is a real-time chat app that encrypts messages in the browser. Each person's key pair is generated on their own device, and the private key stays there.",
    ],
    problem: ["Chat servers usually see everything. The aim was a server that can route, store and expire messages without needing to read them."],
    role: { title: "Sole developer", points: ["Encryption module, socket layer, API and interface"] },
    solution: [
      "Every message gets a fresh AES-256-GCM key. That key is wrapped with the recipient's RSA public key, so only their browser can open it. The server stores the ciphertext, the wrapped key and the initialisation vector.",
      "MongoDB removes old records by itself through time-to-live indexes.",
    ],
    architecture: {
      title: "Where the keys live",
      description:
        "The sender's browser encrypts a message with a new AES key and wraps that key with the recipient's RSA public key. The server relays and stores ciphertext in MongoDB. The recipient's browser unwraps the key with a private key kept in IndexedDB.",
      columns: [["sender"], ["server"], ["mongo", "recipient"], ["keys"]],
      nodes: [
        { id: "sender", label: "Sender's browser", role: "Encrypts", detail: "Creates a one-time AES-GCM key and wraps it with the recipient's RSA-OAEP public key.", tone: "accent" },
        { id: "server", label: "Node.js server", role: "Relays", detail: "Express and Socket.IO pass the encrypted payload along and handle presence and sign-in." },
        { id: "mongo", label: "MongoDB", role: "Stores", detail: "Keeps ciphertext. Time-to-live indexes expire old records." },
        { id: "recipient", label: "Recipient's browser", role: "Decrypts", detail: "Unwraps the message key, then decrypts the message.", tone: "accent" },
        { id: "keys", label: "IndexedDB", role: "Private key", detail: "Generated on the device and never sent to the server.", tone: "green" },
      ],
      edges: [
        { from: "sender", to: "server" },
        { from: "server", to: "mongo" },
        { from: "server", to: "recipient" },
        { from: "keys", to: "recipient", back: true },
      ],
    },
    features: [
      { title: "Keys made on the device", body: "2048-bit RSA key pairs from the Web Crypto API." },
      { title: "A new key per message", body: "Opening one message reveals nothing about the next." },
      { title: "Real-time delivery", body: "Socket.IO for messages and presence." },
      { title: "Automatic expiry", body: "Old records are removed by the database." },
    ],
    outcomes: ["Full source on GitHub."],
    caveat:
      "Known gap: if encryption fails, this version sends the message unencrypted instead of refusing. It should fail closed, so treat ChatPulse as a study project and not a secure messenger.",
  },
  {
    slug: "distributed-web-crawler",
    overview: [
      "A crawler whose workers coordinate through Redis. They share one frontier of URLs, one record of what has been visited and one set of rules about how often a site may be asked for a page.",
    ],
    problem: ["Several workers on one crawl will repeat work and overload hosts unless they agree on what has been done and who is next."],
    role: { title: "Sole developer", points: ["Queue, scheduler, worker, parser, storage and dashboard"] },
    solution: [
      "The frontier is a Redis sorted set, so taking the next URL is a single atomic operation. A URL is marked as visited the moment it is taken, which keeps two workers off the same page.",
      "Before every request, the scheduler checks robots.txt and waits at least one second between calls to the same domain.",
    ],
    architecture: {
      title: "One frontier, many workers",
      description:
        "Seed URLs enter a Redis sorted set. Workers take the next URL, check robots.txt and the per-domain delay, fetch and parse the page, store it in MongoDB and add new links to the frontier. A Streamlit dashboard shows progress.",
      columns: [["seeds"], ["redis"], ["worker"], ["politeness", "parser"], ["mongo", "dashboard"]],
      nodes: [
        { id: "seeds", label: "Seed URLs", role: "Starting points", detail: "Added from the command line." },
        { id: "redis", label: "Redis", role: "Frontier and visited set", detail: "A sorted set orders the queue, and popping from it is atomic.", tone: "accent" },
        { id: "worker", label: "Workers", role: "Five threads by default", detail: "Each one takes a URL, fetches the page and returns for more.", tone: "green" },
        { id: "politeness", label: "Politeness", role: "robots.txt and delay", detail: "Obeys each site's rules and waits at least one second between requests to a domain." },
        { id: "parser", label: "Parser", role: "BeautifulSoup", detail: "Extracts the title, description, text and links.", tone: "accent" },
        { id: "mongo", label: "MongoDB", role: "Page store", detail: "One document per page." },
        { id: "dashboard", label: "Streamlit", role: "Dashboard", detail: "Pages crawled, queue size and recent activity." },
      ],
      edges: [
        { from: "seeds", to: "redis" },
        { from: "redis", to: "worker" },
        { from: "worker", to: "politeness" },
        { from: "worker", to: "parser" },
        { from: "parser", to: "mongo" },
        { from: "parser", to: "redis", back: true, label: "new links" },
        { from: "mongo", to: "dashboard" },
      ],
    },
    features: [
      { title: "Shared frontier", body: "Workers can join or leave without losing the queue." },
      { title: "Polite by default", body: "robots.txt is respected and each domain has its own delay." },
      { title: "One command to run", body: "Docker Compose starts Redis, MongoDB, the workers and the dashboard." },
    ],
    outcomes: ["Full source on GitHub."],
  },
  {
    slug: "flight-delay-prediction",
    overview: [
      "A six-stage batch pipeline that takes flight records from generation to a served prediction. The dataset is synthetic: 100,000 rows with 18 engineered features, created to exercise the pipeline.",
    ],
    problem: ["Most model projects stop at a notebook. The goal was to treat the model as one stage of a pipeline that can be rerun from any point."],
    role: { title: "Sole developer", points: ["Pipeline stages, feature engineering, model, API and dashboard"] },
    solution: [
      "Each stage reads the previous stage's output and writes its own, so a run can skip work that is already done. The trained model is served through a Flask API, with a Streamlit view on top.",
    ],
    architecture: {
      title: "Six stages, each one restartable",
      description:
        "Data is generated, cleaned, turned into features, stored, used to train a model and served through an API and dashboard. Flags allow a run to reuse earlier stages.",
      columns: [["generate"], ["clean"], ["features"], ["store"], ["train"], ["serve"]],
      nodes: [
        { id: "generate", label: "Generate", role: "100,000 rows", detail: "Synthetic flights with realistic structure. No real airline data.", tone: "bronze" },
        { id: "clean", label: "Clean", role: "Types and gaps", detail: "Handles missing values and enforces types.", tone: "silver" },
        { id: "features", label: "Features", role: "18 columns", detail: "Derives the inputs that the model learns from.", tone: "silver" },
        { id: "store", label: "Store", role: "PostgreSQL", detail: "Keeps the prepared data queryable, with SQLite as a local option." },
        { id: "train", label: "Train", role: "XGBoost", detail: "Reached a ROC-AUC of 0.710 on the synthetic data.", tone: "gold" },
        { id: "serve", label: "Serve", role: "Flask and Streamlit", detail: "An API for predictions and a dashboard to explore them.", tone: "accent" },
      ],
      edges: [
        { from: "generate", to: "clean" },
        { from: "clean", to: "features" },
        { from: "features", to: "store" },
        { from: "store", to: "train" },
        { from: "train", to: "serve" },
      ],
    },
    features: [
      { title: "Restartable stages", body: "Skip flags reuse work that is already done." },
      { title: "Served model", body: "Predictions through an API, not only a notebook." },
    ],
    outcomes: ["The demo page is live."],
    caveat:
      "The score of 0.710 was measured on generated data. It says the pipeline learns the pattern it was given, not how well it would predict real delays. The source repository isn't public at the moment.",
  },
  {
    slug: "real-time-retail-data-pipeline",
    overview: ["A streaming pipeline for retail transactions, designed so that a failed load can be replayed without touching the source again."],
    problem: ["When a warehouse load fails halfway, reading the stream again is slow and sometimes impossible. The data has to be safe before it reaches the warehouse."],
    role: { title: "Sole developer", points: ["Stream processing, staging layout, orchestration and warehouse loads"] },
    solution: [
      "Kafka receives the events and Spark Structured Streaming processes them in small batches. Results land in Amazon S3 first. Airflow then loads the staged files into Redshift, so a failed load simply runs again from the same files.",
    ],
    architecture: {
      title: "Stage first, load second",
      description:
        "Retail events flow into Kafka, are processed by Spark Structured Streaming and land in S3. Airflow loads the staged files into Redshift and can replay them after a failure.",
      columns: [["events"], ["kafka"], ["spark"], ["s3", "airflow"], ["redshift"]],
      nodes: [
        { id: "events", label: "Transactions", role: "Source", detail: "Retail events as they happen." },
        { id: "kafka", label: "Kafka", role: "Event log", detail: "Separates the systems that produce events from those that read them.", tone: "accent" },
        { id: "spark", label: "Spark", role: "Micro-batches", detail: "Structured Streaming cleans and shapes events in small batches.", tone: "accent" },
        { id: "s3", label: "Amazon S3", role: "Staging", detail: "Files stay here, which makes a replay routine.", tone: "silver" },
        { id: "airflow", label: "Airflow", role: "Orchestration", detail: "Schedules loads and retries the ones that fail.", tone: "green" },
        { id: "redshift", label: "Redshift", role: "Warehouse", detail: "Columnar tables, ready for analysis.", tone: "gold" },
      ],
      edges: [
        { from: "events", to: "kafka" },
        { from: "kafka", to: "spark" },
        { from: "spark", to: "s3" },
        { from: "airflow", to: "s3" },
        { from: "s3", to: "redshift" },
      ],
    },
    features: [
      { title: "Replayable loads", body: "A failed load runs again from staged files." },
      { title: "Scheduled and retried", body: "Airflow handles the order of work and task-level retries." },
    ],
    outcomes: ["Listed on my resume. The source isn't public at the moment."],
  },
];
