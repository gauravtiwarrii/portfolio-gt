import { describe, expect, it } from "vitest";
import { summariseEvents } from "@/lib/github";

const event = (type: string, at: string, payload = {}, repo = "gauravtiwarrii/pylake") => ({
  id: `${type}-${at}`,
  type,
  created_at: at,
  repo: { name: repo },
  payload,
});

describe("public activity", () => {
  it("merges a day's work on one repository into one entry", () => {
    const items = summariseEvents([
      event("PullRequestEvent", "2026-12-24T10:00:00Z", { action: "opened" }),
      event("PushEvent", "2026-12-24T09:00:00Z"),
      event("PushEvent", "2026-12-24T08:00:00Z"),
      event("PushEvent", "2026-12-19T08:00:00Z"),
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      repo: "pylake",
      url: "https://github.com/gauravtiwarrii/pylake",
      at: "2026-12-24T10:00:00Z",
      text: "Opened a pull request and pushed commits",
    });
    expect(items[1]!.text).toBe("Pushed commits");
  });

  it("splits days where the site's own dates do", () => {
    // 20:00 UTC is already the next day in India.
    const items = summariseEvents([event("PushEvent", "2026-12-24T20:00:00Z"), event("PushEvent", "2026-12-24T10:00:00Z")]);
    expect(items).toHaveLength(2);
  });

  it("keeps repositories apart and leaves out what says nothing about the work", () => {
    const items = summariseEvents([
      event("WatchEvent", "2026-12-24T10:00:00Z", { action: "started" }),
      event("PullRequestEvent", "2026-12-24T10:00:00Z", { action: "closed" }),
      event("CreateEvent", "2026-12-24T10:00:00Z", { ref_type: "branch" }),
      event("CreateEvent", "2026-12-24T10:00:00Z", { ref_type: "repository" }, "gauravtiwarrii/new-thing"),
      event("ReleaseEvent", "2026-12-24T10:00:00Z", { action: "published" }),
    ]);
    expect(items.map((item) => `${item.repo}: ${item.text}`)).toEqual([
      "new-thing: Created the repository",
      "pylake: Published a release",
    ]);
  });
});
