import { describe, expect, it } from "vitest";
import { fuzzyScore, searchScore } from "@/lib/fuzzy";

describe("fuzzyScore", () => {
  it("prefers a word start over the middle of a word", () => {
    expect(fuzzyScore("lake", "Lake house")).toBeGreaterThan(fuzzyScore("lake", "PyLake"));
  });
  it("matches letters in order, across words", () => {
    expect(fuzzyScore("vpl", "View PyLake")).toBeGreaterThan(0);
  });
  it("ignores letters in the wrong order or scattered about", () => {
    expect(fuzzyScore("ekal", "PyLake")).toBe(0);
    expect(fuzzyScore("xyz", "PyLake")).toBe(0);
    expect(fuzzyScore("ooo", "a long phrase of loose words over there")).toBe(0);
  });
  it("treats an empty query as a match for everything", () => {
    expect(fuzzyScore("  ", "anything")).toBeGreaterThan(0);
  });
});

describe("searchScore", () => {
  const pylake = { label: "View PyLake", keywords: "lakehouse duckdb polars" };
  const crawler = { label: "Distributed Web Crawler", keywords: "Python Redis PostgreSQL", hint: "Five workers sharing one Redis frontier, politely" };
  const theme = { label: "Toggle Theme", keywords: "dark light mode" };
  const resume = { label: "Download Resume: Data Engineering", keywords: "cv pdf" };

  it("forgives missing letters in the label, not in what nobody sees", () => {
    expect(searchScore("pylke", pylake)).toBeGreaterThan(0);
    expect(searchScore("pyl", pylake)).toBeGreaterThan(0);
    expect(searchScore("pyl", crawler)).toBe(0);
  });
  it("takes words in any order, from the label and the keywords", () => {
    expect(searchScore("dark theme", theme)).toBeGreaterThan(0);
    expect(searchScore("data engineer resume", resume)).toBeGreaterThan(0);
    expect(searchScore("dark theme", resume)).toBe(0);
  });
  it("ranks the label above the keywords and the hint", () => {
    const [label, keyword, hint] = [{ label: "Redis" }, { label: "Crawler", keywords: "Redis" }, { label: "Crawler", hint: "Redis" }];
    expect(searchScore("redis", label!)).toBeGreaterThan(searchScore("redis", keyword!));
    expect(searchScore("redis", keyword!)).toBeGreaterThan(searchScore("redis", hint!));
  });
});
