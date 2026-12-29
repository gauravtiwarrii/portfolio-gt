"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { complete, type Effect, type Line, runCommand } from "@/lib/engineer/terminal";
import { cn } from "@/lib/cn";

interface Entry {
  id: number;
  input: string;
  lines: Line[];
}

const PROMPT = "~/gaurav-tiwari $";

export function Terminal({ files, onEffect }: { files: readonly string[]; onEffect: (effect: Effect) => void }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const history = useRef<string[]>([]);
  const cursor = useRef(0);
  const nextId = useRef(1);
  const screen = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [entries]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.slice(0, 200);
    const { lines, effect } = runCommand(text, files);
    if (text.trim()) history.current.push(text);
    cursor.current = history.current.length;
    setDraft("");
    setEntries((current) =>
      effect?.type === "clear" ? [] : [...current.slice(-60), { id: nextId.current++, input: text, lines }],
    );
    if (effect) onEffect(effect);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (!history.current.length) return;
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      cursor.current = Math.min(history.current.length, Math.max(0, cursor.current + step));
      setDraft(history.current[cursor.current] ?? "");
    } else if (event.key === "Tab" && draft && !event.shiftKey) {
      const next = complete(draft, files);
      // With nothing left to complete, Tab moves focus on as usual.
      if (next !== draft) {
        event.preventDefault();
        setDraft(next);
      }
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      setEntries([]);
    }
  }

  return (
    <div
      className="term"
      onClick={() => {
        if (!window.getSelection()?.toString()) input.current?.focus({ preventScroll: true });
      }}
    >
      <div ref={screen} className="term-screen" role="log" aria-label="Terminal output" tabIndex={0}>
        <p className="text-fg-3">A pretend terminal. It only knows this site, and nothing runs on a server. Type help to start.</p>
        {entries.map((entry) => (
          <div key={entry.id}>
            <p>
              <span className="term-prompt" aria-hidden="true">
                {PROMPT}
              </span>{" "}
              {entry.input}
            </p>
            {entry.lines.map((item, index) => (
              <p key={index} className={cn("term-line", item.tone && `is-${item.tone}`)}>
                {item.href ? (
                  item.href.startsWith("/") && !item.href.endsWith(".pdf") ? (
                    <Link href={item.href}>{item.text}</Link>
                  ) : (
                    <a href={item.href}>{item.text}</a>
                  )
                ) : (
                  item.text
                )}
              </p>
            ))}
          </div>
        ))}
        <form onSubmit={submit} className="flex gap-2">
          <label htmlFor="term-input" className="term-prompt">
            <span aria-hidden="true">{PROMPT}</span>
            <span className="sr-only">Command</span>
          </label>
          <input
            ref={input}
            id="term-input"
            value={draft}
            maxLength={200}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
          />
        </form>
      </div>
    </div>
  );
}
