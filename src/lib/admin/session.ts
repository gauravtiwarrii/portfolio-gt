import "server-only";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

/**
 * Signed, self-contained sessions: "expiry.nonce.signature". Nothing in the
 * cookie can be made up without the key, and the key never leaves the server.
 */
export const SESSION_COOKIE = "gt-admin";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

let cached: { from: string; key: Buffer } | undefined;

/**
 * Slow on purpose, so a leaked cookie can't be used to guess the password.
 * Changing the password or the secret signs everyone out.
 */
function signingKey(): Buffer | null {
  const { ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: secret = "" } = serverEnv();
  if (!password) return null;
  const from = JSON.stringify([password, secret]);
  if (cached?.from !== from) cached = { from, key: scryptSync(password, `gt-admin:${secret}`, 32) };
  return cached.key;
}

const sign = (payload: string, key: Buffer) => createHmac("sha256", key).update(payload).digest();

export function adminConfigured(): boolean {
  return Boolean(serverEnv().ADMIN_PASSWORD);
}

export function createSession(now = Date.now()): string | null {
  const key = signingKey();
  if (!key) return null;
  const payload = `${Math.floor(now / 1000) + SESSION_SECONDS}.${randomBytes(16).toString("base64url")}`;
  return `${payload}.${sign(payload, key).toString("base64url")}`;
}

export function verifySession(token: string | undefined, now = Date.now()): boolean {
  const match = /^(\d{10})\.([\w-]{22})\.([\w-]{43})$/.exec(token ?? "");
  const key = match ? signingKey() : null;
  if (!match || !key) return false;
  const given = Buffer.from(match[3]!, "base64url");
  const expected = sign(`${match[1]}.${match[2]}`, key);
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(match[1]) * 1000 > now;
}

/** Compares digests, so neither length nor content leaks through timing. */
export function passwordMatches(attempt: string): boolean {
  const { ADMIN_PASSWORD: password } = serverEnv();
  if (!password) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(attempt), digest(password));
}
