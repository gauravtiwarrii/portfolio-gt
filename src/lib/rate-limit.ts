import "server-only";
import { createHash } from "node:crypto";
import { serverEnv } from "./env";

/**
 * Fixed-window limits. Counts live in this process by default, which slows
 * abuse down but resets with the server. Add Upstash credentials to share the
 * counts between instances.
 */
interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();
const MAX_KEYS = 5000;

export interface LimitResult {
  ok: boolean;
  /** Seconds until the visitor can try again. */
  retryAfter: number;
}

function memoryLimit(key: string, limit: number, seconds: number, now: number): LimitResult {
  if (windows.size > MAX_KEYS) {
    for (const [name, entry] of windows) if (entry.resetAt <= now) windows.delete(name);
    if (windows.size > MAX_KEYS) windows.clear();
  }
  const current = windows.get(key);
  const entry = current && current.resetAt > now ? current : { count: 0, resetAt: now + seconds * 1000 };
  entry.count += 1;
  windows.set(key, entry);
  return { ok: entry.count <= limit, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
}

async function sharedLimit(key: string, limit: number, seconds: number): Promise<LimitResult | null> {
  const { UPSTASH_REDIS_REST_URL: base, UPSTASH_REDIS_REST_TOKEN: token } = serverEnv();
  if (!base || !token) return null;
  try {
    const response = await fetch(`${base.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["SET", key, 0, "EX", seconds, "NX"],
        ["INCR", key],
        ["TTL", key],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const [, count, ttl] = (await response.json()) as { result: number }[];
    if (typeof count?.result !== "number") return null;
    return { ok: count.result <= limit, retryAfter: Math.max(1, ttl?.result ?? seconds) };
  } catch {
    return null;
  }
}

export async function rateLimit(key: string, limit: number, seconds: number): Promise<LimitResult> {
  return (await sharedLimit(`rl:${key}`, limit, seconds)) ?? memoryLimit(key, limit, seconds, Date.now());
}

/** Forgets a key, for example when the action it guarded didn't go through. */
export async function releaseLimit(key: string): Promise<void> {
  windows.delete(key);
  const { UPSTASH_REDIS_REST_URL: base, UPSTASH_REDIS_REST_TOKEN: token } = serverEnv();
  if (!base || !token) return;
  await fetch(`${base.replace(/\/+$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([["DEL", `rl:${key}`]]),
    cache: "no-store",
    signal: AbortSignal.timeout(1500),
  }).catch(() => undefined);
}

/** A one-way tag for the caller, so addresses are never stored or logged. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("x-real-ip") || "local";
  return createHash("sha256").update(`gt:${address}`).digest("hex").slice(0, 24);
}

/** Same-origin check for JSON endpoints. Browsers always send one of these. */
export function sameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/** Reads JSON with a hard size cap, so a huge body is dropped early. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return null;
  const body = await request.text();
  if (Buffer.byteLength(body) > maxBytes) return null;
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return null;
  }
}
