"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const NAMES: Record<string, string> = {
  python: "Python",
  sql: "SQL",
  typescript: "TypeScript",
  ts: "TypeScript",
  javascript: "JavaScript",
  bash: "Shell",
  json: "JSON",
  yaml: "YAML",
  text: "Text",
};

interface CodeBlockProps extends React.ComponentPropsWithoutRef<"pre"> {
  "data-language"?: string;
  /** Shown instead of the language, for example a file path. */
  title?: string;
  /** Highlighted markup from the server, when there are no children. */
  html?: string;
}

export function CodeBlock({ "data-language": language, title, html, children, ...rest }: CodeBlockProps) {
  const body = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const label = title ?? NAMES[language ?? ""] ?? language ?? "Code";

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(body.current?.textContent?.trimEnd() ?? "");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code">
      <div className="flex min-h-10 items-center justify-between gap-4 border-b border-line pr-1.5 pl-5 text-[0.8125rem] text-fg-3">
        <span className="truncate">{label}</span>
        <button type="button" onClick={copy} className="btn btn-quiet btn-sm" aria-label={`Copy code: ${label}`}>
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      {html ? (
        <div ref={body} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <div ref={body}>
          <pre tabIndex={0} {...rest}>
            {children}
          </pre>
        </div>
      )}
    </div>
  );
}
