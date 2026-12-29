import { z } from "zod";
import { MAX_QUESTION, MAX_TURNS } from "./protocol";

z.config({ jitless: true });

export const chatRequest = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .min(1)
    .max(MAX_TURNS)
    .refine((messages) => {
      const last = messages.at(-1);
      return last?.role === "user" && last.content.length <= MAX_QUESTION;
    }, `Questions can be up to ${MAX_QUESTION} characters.`),
});
