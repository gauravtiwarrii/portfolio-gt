import { chatRequest } from "@/lib/assistant/chat-request";
import type { ChatEvent } from "@/lib/assistant/protocol";
import { systemPrompt } from "@/lib/assistant/prompt";
import { aiProvider } from "@/lib/env";
import { clientKey, rateLimit, readJson, sameOrigin } from "@/lib/rate-limit";

const MAX_BODY = 40_000;
const MAX_ANSWER_TOKENS = 450;

const fail = (message: string, status: number, headers?: HeadersInit) =>
  Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Tells the page which kind of assistant it has, without naming a provider. */
export function GET() {
  return Response.json({ mode: aiProvider() ? "ai" : "local" }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("That request didn't come from this site.", 403);

  const provider = aiProvider();
  if (!provider) return fail("No AI model is connected.", 503);

  const parsed = chatRequest.safeParse(await readJson(request, MAX_BODY));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That question couldn't be read.", 422);

  const key = clientKey(request);
  for (const [name, limit, seconds] of [
    ["chat-minute", 8, 60],
    ["chat-day", 60, 86_400],
  ] as const) {
    const result = await rateLimit(`${name}:${key}`, limit, seconds);
    if (!result.ok) {
      return fail("That's a lot of questions in a short time. Please wait a little and try again.", 429, {
        "Retry-After": String(result.retryAfter),
      });
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: provider.model,
        messages: [{ role: "system", content: systemPrompt }, ...parsed.data.messages],
        temperature: 0.2,
        max_tokens: MAX_ANSWER_TOKENS,
        stream: true,
      }),
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    });
  } catch {
    return fail("The assistant didn't answer.", 502);
  }
  if (!upstream.ok || !upstream.body) {
    console.error("Assistant provider answered", upstream.status);
    return fail("The assistant didn't answer.", 502);
  }

  const encoder = new TextEncoder();
  const line = (event: ChatEvent) => encoder.encode(`${JSON.stringify(event)}\n`);
  const reader = upstream.body.pipeThrough(new TextDecoderStream()).getReader();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const raw of lines) {
            const data = raw.replace(/^data:\s*/, "").trim();
            if (!raw.startsWith("data:") || !data || data === "[DONE]") continue;
            const chunk = JSON.parse(data) as { choices?: { delta?: { content?: string | null } }[] };
            const text = chunk.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(line({ text }));
          }
        }
        controller.enqueue(line({ done: true }));
      } catch {
        if (!request.signal.aborted) controller.enqueue(line({ error: "The answer was cut off." }));
      } finally {
        controller.close();
      }
    },
    async cancel() {
      await reader.cancel();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
