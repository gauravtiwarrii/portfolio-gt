import "server-only";
import { profile } from "@/data/profile";
import { formatDay } from "@/lib/format";

/**
 * Live GitHub data, fetched on the server and cached for an hour. Every number
 * comes from the API. When it can't be reached the caller gets a reason, never
 * a stand-in value.
 */
export const GITHUB_REVALIDATE = 3600;

const API = "https://api.github.com";

export interface RepoSummary {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  url: string;
  homepage: string | null;
  pushedAt: string;
}

export interface ActivityItem {
  id: string;
  text: string;
  repo: string;
  url: string;
  at: string;
}

export interface ContributionCalendar {
  total: number;
  weeks: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[][];
}

export type GitHubOverview =
  | {
      available: true;
      url: string;
      followers: number;
      publicRepos: number;
      stars: number;
      since: string;
      repos: RepoSummary[];
      languages: { name: string; count: number }[];
      activity: ActivityItem[];
      calendar: ContributionCalendar | null;
      fetchedAt: string;
    }
  | { available: false; reason: "rate-limited" | "unreachable" };

interface ApiUser {
  html_url: string;
  followers: number;
  public_repos: number;
  created_at: string;
}

interface ApiRepo {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  html_url: string;
  homepage: string | null;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
  size: number;
}

interface ApiEvent {
  id: string;
  type: string;
  created_at: string;
  repo: { name: string };
  payload: { action?: string; ref_type?: string; ref?: string | null };
}

class RateLimited extends Error {}

function headers(): HeadersInit {
  const token = process.env.GITHUB_TOKEN?.trim();
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "portfolio-site",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: headers(),
    signal: AbortSignal.timeout(8000),
    next: { revalidate: GITHUB_REVALIDATE, tags: ["github"] },
  });
  if (response.status === 403 || response.status === 429) throw new RateLimited();
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return (await response.json()) as T;
}

const user = () => request<ApiUser>(`/users/${profile.githubUsername}`);
const ownRepos = () =>
  request<ApiRepo[]>(`/users/${profile.githubUsername}/repos?type=owner&sort=pushed&per_page=100`);

const actions = new Intl.ListFormat("en", { type: "conjunction" });

function describe({ type, payload }: ApiEvent): string | null {
  if (type === "PushEvent") return "pushed commits";
  if (type === "ReleaseEvent" && payload.action === "published") return "published a release";
  if (type === "PullRequestEvent" && payload.action === "opened") return "opened a pull request";
  if (type === "IssuesEvent" && payload.action === "opened") return "opened an issue";
  if (type === "CreateEvent" && payload.ref_type === "repository") return "created the repository";
  if (type === "CreateEvent" && payload.ref_type === "tag") return "tagged a version";
  return null;
}

/** Public events, newest first, with everything done to a repository on one day in one entry. */
export function summariseEvents(events: ApiEvent[]): ActivityItem[] {
  const entries = new Map<string, Omit<ActivityItem, "text"> & { done: Set<string> }>();

  for (const event of events) {
    const action = describe(event);
    if (!action) continue;
    const key = `${event.repo.name}|${formatDay(event.created_at)}`;
    const entry = entries.get(key);
    if (entry) entry.done.add(action);
    else {
      entries.set(key, {
        id: event.id,
        repo: event.repo.name.split("/").pop() ?? event.repo.name,
        url: `https://github.com/${event.repo.name}`,
        at: event.created_at,
        done: new Set([action]),
      });
    }
  }

  return [...entries.values()].map(({ done, ...entry }) => {
    const text = actions.format(done);
    return { ...entry, text: text.charAt(0).toUpperCase() + text.slice(1) };
  });
}

const LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
} as const;

/** The contribution calendar needs GraphQL, and GraphQL needs a token. */
async function calendar(): Promise<ContributionCalendar | null> {
  if (!process.env.GITHUB_TOKEN?.trim()) return null;
  try {
    const response = await fetch(`${API}/graphql`, {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `query($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks { contributionDays { date contributionCount contributionLevel } }
              }
            }
          }
        }`,
        variables: { login: profile.githubUsername },
      }),
      signal: AbortSignal.timeout(8000),
      next: { revalidate: GITHUB_REVALIDATE, tags: ["github"] },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as {
      data?: {
        user?: {
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: number;
              weeks: {
                contributionDays: {
                  date: string;
                  contributionCount: number;
                  contributionLevel: keyof typeof LEVELS;
                }[];
              }[];
            };
          };
        };
      };
    };
    const found = body.data?.user?.contributionsCollection.contributionCalendar;
    if (!found) return null;
    return {
      total: found.totalContributions,
      weeks: found.weeks.map((week) =>
        week.contributionDays.map((day) => ({
          date: day.date,
          count: day.contributionCount,
          level: LEVELS[day.contributionLevel] ?? 0,
        })),
      ),
    };
  } catch {
    return null;
  }
}

export async function getGitHubOverview(): Promise<GitHubOverview> {
  try {
    const [account, repos, events, contributions] = await Promise.all([
      user(),
      ownRepos(),
      request<ApiEvent[]>(`/users/${profile.githubUsername}/events/public?per_page=100`).catch(
        () => [] as ApiEvent[],
      ),
      calendar(),
    ]);

    // Forks aren't mine, and empty repositories have nothing to show.
    const own = repos.filter((repo) => !repo.fork && repo.size > 0);
    const counts = new Map<string, number>();
    for (const repo of own) {
      if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    }

    return {
      available: true,
      url: account.html_url,
      followers: account.followers,
      publicRepos: account.public_repos,
      stars: own.reduce((sum, repo) => sum + repo.stargazers_count, 0),
      since: account.created_at,
      repos: own
        .filter((repo) => !repo.archived)
        .map((repo) => ({
          name: repo.name,
          description: repo.description,
          language: repo.language,
          stars: repo.stargazers_count,
          forks: repo.forks_count,
          url: repo.html_url,
          homepage: repo.homepage || null,
          pushedAt: repo.pushed_at,
        })),
      languages: [...counts]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      activity: summariseEvents(events),
      calendar: contributions,
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    return {
      available: false,
      reason: error instanceof RateLimited ? "rate-limited" : "unreachable",
    };
  }
}

/** Date of the last public push to one repository, or null if GitHub is quiet. */
export async function getLastPush(repo: string): Promise<string | null> {
  try {
    const repos = await ownRepos();
    return repos.find((item) => item.name.toLowerCase() === repo.toLowerCase())?.pushed_at ?? null;
  } catch {
    return null;
  }
}
