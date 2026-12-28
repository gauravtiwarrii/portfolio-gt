import "server-only";
import { z } from "zod";

/**
 * Server configuration. Everything is optional: a missing or malformed value
 * switches its feature off instead of breaking the site.
 */
const text = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();
const url = text.pipe(z.url({ protocol: /^https?$/ }).optional()).catch(undefined);

const schema = z.object({
  RESEND_API_KEY: text,
  CONTACT_TO: text.pipe(z.email().optional()).catch(undefined),
  CONTACT_FROM: text,
  AI_API_KEY: text,
  GROQ_API_KEY: text,
  AI_BASE_URL: url,
  AI_MODEL: text,
  UPSTASH_REDIS_REST_URL: url,
  UPSTASH_REDIS_REST_TOKEN: text,
  ADMIN_PASSWORD: text,
  ADMIN_SESSION_SECRET: text,
});

export function serverEnv() {
  return schema.parse(process.env);
}

export function contactConfigured(): boolean {
  return Boolean(serverEnv().RESEND_API_KEY);
}

export interface AiProvider {
  baseUrl: string;
  apiKey: string;
  model: string;
}

/** Any OpenAI-compatible endpoint. The model has no default, because names go stale. */
export function aiProvider(): AiProvider | null {
  const env = serverEnv();
  const apiKey = env.AI_API_KEY ?? env.GROQ_API_KEY;
  if (!apiKey || !env.AI_MODEL) return null;
  const fallback = env.AI_API_KEY ? "https://api.openai.com/v1" : "https://api.groq.com/openai/v1";
  return { apiKey, model: env.AI_MODEL, baseUrl: (env.AI_BASE_URL ?? fallback).replace(/\/+$/, "") };
}
