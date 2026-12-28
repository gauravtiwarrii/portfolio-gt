"use client";

import { ArrowUp, RotateCcw, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useModal } from "@/hooks/use-modal";
import { suggestedQuestions } from "@/lib/assistant/knowledge";
import { answerLocally } from "@/lib/assistant/local";
import { type ChatEvent, type ChatMessage, type ChatMode, MAX_QUESTION, MAX_TURNS } from "@/lib/assistant/protocol";
import { RichText } from "./RichText";

interface AskGauravProps {
  open: boolean;
  prompt: { text: string; id: number } | null;
  onClose: () => void;
}

interface Message extends ChatMessage {
  id: number;
  /** How this reply was made. Shown when it differs from the current mode. */
  source?: ChatMode;
  note?: string;
}

export default function AskGaurav({ open, prompt, onClose }: AskGauravProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController>(null);
  const handled = useRef(0);
  const nextId = useRef(1);
  const mode = useRef<ChatMode | null>(null);
  const [label, setLabel] = useState<ChatMode | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  useModal(dialog, open, onClose);

  const getMode = useCallback(async (): Promise<ChatMode> => {
    if (mode.current) return mode.current;
    try {
      const response = await fetch("/api/chat");
      mode.current = ((await response.json()) as { mode: ChatMode }).mode === "ai" ? "ai" : "local";
    } catch {
      mode.current = "local";
    }
    setLabel(mode.current);
    return mode.current;
  }, []);

  const patch = useCallback((id: number, change: Partial<Message>) => {
    setMessages((current) => current.map((message) => (message.id === id ? { ...message, ...change } : message)));
  }, []);

  const ask = useCallback(
    async (question: string, history: readonly Message[]) => {
      const text = question.trim().slice(0, MAX_QUESTION);
      if (!text) return;
      const mine: Message = { id: nextId.current++, role: "user", content: text };
      const reply: Message = { id: nextId.current++, role: "assistant", content: "" };
      setMessages([...history, mine, reply]);
      setDraft("");
      setBusy(true);

      const local = (note?: string) =>
        patch(reply.id, { content: answerLocally(text).text, source: "local", note });

      if ((await getMode()) === "local") {
        local();
        setBusy(false);
        return;
      }

      const controller = new AbortController();
      abort.current = controller;
      let answer = "";
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...history, mine]
              .filter((message) => message.content)
              .slice(-(MAX_TURNS - 1))
              .map(({ role, content }) => ({ role, content })),
          }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const { error } = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(error ?? "The assistant didn't answer.");
        }
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line) continue;
            const event = JSON.parse(line) as ChatEvent;
            if ("text" in event) {
              answer += event.text;
              patch(reply.id, { content: answer, source: "ai" });
            } else if ("error" in event) {
              patch(reply.id, { note: event.error });
            }
          }
        }
        if (!answer) throw new Error("The assistant didn't answer.");
      } catch (error) {
        if (controller.signal.aborted) {
          patch(reply.id, { content: answer || "Stopped.", note: answer ? "Stopped." : undefined });
        } else if (answer) {
          patch(reply.id, { note: "The answer was cut off." });
        } else {
          local(`${error instanceof Error ? error.message : "The assistant didn't answer."} This is a site search result instead.`);
        }
      } finally {
        abort.current = null;
        setBusy(false);
      }
    },
    [getMode, patch],
  );

  useEffect(() => {
    if (open) void getMode();
    else abort.current?.abort();
  }, [open, getMode]);

  // A question handed over by a button elsewhere on the page.
  useEffect(() => {
    if (!open || !prompt || handled.current === prompt.id) return;
    handled.current = prompt.id;
    void ask(prompt.text, messages);
  }, [open, prompt, ask, messages]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages]);

  const last = messages.at(-1);

  return (
    <dialog ref={dialog} data-modal className="chat-dialog" aria-labelledby="chat-title">
      <div className="sheet chat-sheet">
        <header className="flex items-start justify-between gap-4 border-b border-line py-4 pr-3 pl-5">
          <div>
            <h2 id="chat-title" className="font-medium">
              Ask Gaurav
            </h2>
            <p className="mt-0.5 text-small text-fg-3">
              {label === "ai"
                ? "An AI assistant, not Gaurav. It can be wrong."
                : label === "local"
                  ? "Site search. No AI model is connected."
                  : "Checking what's available"}
            </p>
          </div>
          <div className="flex">
            {messages.length ? (
              <button
                type="button"
                className="icon-btn"
                aria-label="Clear this conversation"
                onClick={() => {
                  abort.current?.abort();
                  setMessages([]);
                  field.current?.focus();
                }}
              >
                <RotateCcw size={17} aria-hidden="true" />
              </button>
            ) : null}
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
              <X size={19} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div ref={log} className="chat-log" role="log" aria-live="polite" aria-busy={busy} tabIndex={0} aria-label="Conversation">
          {messages.length ? (
            messages.map((message) =>
              message.role === "user" ? (
                <p key={message.id} className="chat-question">
                  <span className="sr-only">You asked: </span>
                  {message.content}
                </p>
              ) : (
                <div key={message.id} className="chat-answer">
                  {message.content ? (
                    <RichText text={message.content} onNavigate={onClose} />
                  ) : (
                    <span className="chat-wait" role="status">
                      <span className="sr-only">Working on an answer</span>
                    </span>
                  )}
                  {message.note ? <p className="mt-3 text-small text-fg-3">{message.note}</p> : null}
                </div>
              ),
            )
          ) : (
            <div>
              <p className="text-fg-2">
                Ask about projects, skills, experience or availability. Answers come only from what&apos;s public on this
                site.
              </p>
              <ul className="mt-5 grid gap-2">
                {suggestedQuestions.map((question) => (
                  <li key={question}>
                    <button type="button" className="chat-suggestion" onClick={() => void ask(question, messages)}>
                      {question}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <form
          className="chat-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) void ask(draft, messages);
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            Your question
          </label>
          <textarea
            ref={field}
            id="chat-input"
            autoFocus
            rows={1}
            value={draft}
            maxLength={MAX_QUESTION}
            placeholder={last ? "Ask something else" : "Ask a question"}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {busy && label === "ai" ? (
            <button type="button" className="chat-send" aria-label="Stop the answer" onClick={() => abort.current?.abort()}>
              <Square size={13} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" className="chat-send" aria-label="Send question" disabled={!draft.trim() || busy}>
              <ArrowUp size={18} aria-hidden="true" />
            </button>
          )}
        </form>
        {label === "ai" ? (
          <p className="px-5 pb-4 text-[0.8125rem] text-fg-3">
            Questions go to an AI provider to be answered. Leave out anything private.
          </p>
        ) : null}
      </div>
    </dialog>
  );
}
