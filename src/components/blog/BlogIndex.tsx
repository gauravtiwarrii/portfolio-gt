"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { PostMeta } from "@/lib/blog";
import { PostList } from "./PostList";

export function BlogIndex({ posts }: { posts: readonly PostMeta[] }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) for (const name of post.tags) counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  }, [posts]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = posts.filter((post) => {
    const text = `${post.title} ${post.excerpt} ${post.tags.join(" ")}`.toLowerCase();
    return (!tag || post.tags.includes(tag)) && words.every((word) => text.includes(word));
  });
  const filtering = Boolean(tag || words.length);

  return (
    <div>
      <div className="grid gap-5">
        <label className="search-field">
          <span className="sr-only">Search articles</span>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search articles"
            autoComplete="off"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
          {tags.map((name) => (
            <button
              key={name}
              type="button"
              className="filter"
              aria-pressed={tag === name}
              onClick={() => setTag((current) => (current === name ? null : name))}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">
        {filtering ? `${found.length} of ${posts.length} articles` : ""}
      </p>
      {found.length ? (
        <div className="mt-12">
          <PostList posts={found} feature={!filtering} heading="h2" />
        </div>
      ) : (
        <div className="mt-12 border-t border-line-2 py-16">
          <p className="text-heading">Nothing matches that yet.</p>
          <button
            type="button"
            className="btn btn-line mt-5"
            onClick={() => {
              setQuery("");
              setTag(null);
            }}
          >
            Show all articles
          </button>
        </div>
      )}
    </div>
  );
}
