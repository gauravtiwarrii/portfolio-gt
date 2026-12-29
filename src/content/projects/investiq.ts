import type { CaseStudy } from "@/types";

export const investiq: CaseStudy = {
  slug: "investiq",
  overview: [
    "InvestIQ researches a listed company and writes an investment view. You type a name, and a LangGraph workflow collects live sources, runs five analyses side by side, drafts a thesis and passes it to a reviewer before you see it.",
    "I built it in June 2026 as a take-home project for an AI engineering internship application. It is a demonstration of agent design, not financial advice and not client work.",
  ],
  problem: [
    "A single prompt that asks a model to analyse a company tends to produce confident prose with nothing behind it. The model has no current data, mixes different kinds of reasoning and never checks itself.",
    "The task was to build something that gathers evidence first, separates the analysis into parts that can be inspected, and gives a second opinion the power to say no.",
  ],
  role: {
    title: "Sole developer",
    points: [
      "Designed the agent graph, prompts and output schemas",
      "Built the streaming API, the report interface and sign-in",
      "Deployed it with caching and a daily limit to control cost",
    ],
  },
  challenges: [
    {
      title: "Keeping agents in their lane",
      body: "Eight agents that return free text would be impossible to combine. Each needed a strict contract for what it hands over.",
    },
    {
      title: "Staying inside rate limits",
      body: "Five model calls at the same moment ran into the provider's limits.",
    },
    {
      title: "Making a long run bearable",
      body: "A full report takes a while. A blank page with a spinner would feel broken.",
    },
  ],
  solution: [
    "The work is a graph with five nodes. Research runs first, because everything else depends on it. Financial, news, risk, technical and sentiment analysis then run in parallel. An investment agent writes the thesis, and a reviewer either accepts it or returns comments.",
    "A rejected thesis goes back at most twice. The limit is part of the graph itself, so a disagreement between agents can't turn into an endless loop.",
  ],
  architecture: {
    title: "The agent graph",
    description:
      "Research feeds five parallel analyses: financial, news, risk, technical and sentiment. Their results go to an investment agent, then to a reviewer. The reviewer can return the thesis for revision up to twice before the final report is produced.",
    columns: [
      ["research"],
      ["financial", "news", "risk", "technical", "sentiment"],
      ["investment"],
      ["reviewer"],
      ["report"],
    ],
    nodes: [
      {
        id: "research",
        label: "Research",
        role: "Runs first",
        detail: "Finds the ticker, pulls market data from Yahoo Finance and searches the web with Tavily.",
        tone: "accent",
      },
      { id: "financial", label: "Financial", role: "At once", detail: "Reads the numbers: valuation, growth, margins and debt." },
      { id: "news", label: "News", role: "After 3 s", detail: "Summarises recent coverage and what changed." },
      { id: "risk", label: "Risk", role: "After 6 s", detail: "Looks for what could go wrong." },
      { id: "technical", label: "Technical", role: "After 9 s", detail: "Reads the price history." },
      { id: "sentiment", label: "Sentiment", role: "After 12 s", detail: "Weighs how the market talks about the company." },
      {
        id: "investment",
        label: "Investment",
        role: "Writes the thesis",
        detail: "Combines the five analyses into one view, and revises it when the reviewer objects.",
        tone: "gold",
      },
      {
        id: "reviewer",
        label: "Reviewer",
        role: "Can say no",
        detail: "Checks the thesis against the evidence. It either accepts or sends comments back, at most twice.",
        tone: "cyan",
      },
      { id: "report", label: "Report", role: "Final output", detail: "Streams to the page, and can be saved by signed-in users.", tone: "green" },
    ],
    edges: [
      { from: "research", to: "financial" },
      { from: "research", to: "news" },
      { from: "research", to: "risk" },
      { from: "research", to: "technical" },
      { from: "research", to: "sentiment" },
      { from: "financial", to: "investment" },
      { from: "news", to: "investment" },
      { from: "risk", to: "investment" },
      { from: "technical", to: "investment" },
      { from: "sentiment", to: "investment" },
      { from: "investment", to: "reviewer" },
      { from: "reviewer", to: "investment", back: true, label: "revise, twice at most" },
      { from: "reviewer", to: "report" },
    ],
  },
  features: [
    { title: "Live sources", body: "Market data from Yahoo Finance and web search through Tavily, gathered before any analysis." },
    { title: "Five parallel analyses", body: "Financial, news, risk, technical and sentiment, each with its own prompt and schema." },
    { title: "A reviewer with a veto", body: "Rejected theses go back with comments, up to two times." },
    { title: "Streaming progress", body: "Server-sent events show each stage as it finishes." },
    { title: "Saved reports", body: "Supabase sign-in and storage for people who want to keep a report." },
    { title: "Cost control", body: "Results are cached for 24 hours, and each visitor is limited to 50 runs a day." },
  ],
  decisions: [
    {
      decision: "Model the workflow as a graph",
      why: "The order of work, the parallel step and the revision loop are all visible in one file. Two more analyses joined later without changing the shape of the graph.",
      tradeoff: "A graph library is more machinery than a chain of function calls.",
    },
    {
      decision: "Stagger the parallel calls",
      why: "Starting each analysis three seconds after the last keeps requests under the provider's rate limit while they still overlap.",
      tradeoff: "The last analysis starts twelve seconds in, which adds to the total time.",
    },
    {
      decision: "Validate every hand-off",
      why: "Each agent's output is parsed with Zod, so a malformed answer fails where it happened and not three steps later.",
    },
  ],
  implementation: [
    {
      title: "The rule that ends the argument",
      body: "One routing function decides what happens after review. The revision count lives in the graph's state, so the limit holds no matter what the agents say.",
      code: {
        language: "typescript",
        caption: "From src/lib/graph/investment-graph.ts",
        source: `function routeAfterReview(state: GraphState) {
  if (state.error) return END;
  if (state.reviewComments && state.revisionCount < 2) {
    return "investment"; // Go back to investment analyst
  }
  return "report"; // Proceed to report generation
}

builder.addEdge("investment", "reviewer");
builder.addConditionalEdges("reviewer", routeAfterReview, {
  investment: "investment",
  report: "report",
  [END]: END,
});`,
      },
    },
  ],
  screenshots: [
    {
      src: "/projects/investiq/home.webp",
      alt: "InvestIQ home page with a company search box",
      caption: "Starting a report. The page still counts the first six agents; the graph now runs eight.",
      width: 1920,
      height: 1200,
      frame: "browser",
    },
  ],
  testing: [
    "Schemas check every agent's output at run time. The project has no automated test suite, which is the first thing I would add.",
  ],
  outcomes: ["Live and usable, with the full source on GitHub."],
  lessons: [
    "Bound every loop in the graph, not in the prompt. A model can be talked out of an instruction, but it can't change an if statement.",
    "Fail closed. If the reviewer itself errors, this version accepts the thesis. A reviewer that can't answer should hold the report, not wave it through.",
  ],
  future: [
    "Tests for the routing logic and the schemas",
    "Make the reviewer fail closed",
    "Show the source behind each claim in the report",
  ],
  caveat: "InvestIQ is a technical demonstration. Nothing it writes is financial advice.",
};
