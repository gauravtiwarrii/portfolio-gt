"use client";

import { ArrowLeft, Download, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useDeferredValue, useEffect, useMemo, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { type AdminResponse, fieldErrors, type PostInput, postInput, slugify } from "@/lib/admin/post-input";
import { cn } from "@/lib/cn";
import { missingForPublish, readingMinutes } from "@/lib/publishing";
import { ReadOnlyNotice } from "./ReadOnlyNotice";

interface PostEditorProps {
  writable: boolean;
  existing?: PostInput & { revision: string };
}

const blank = (): PostInput => ({
  slug: "",
  title: "",
  excerpt: "",
  date: new Date().toLocaleDateString("en-CA"),
  tags: [],
  draft: true,
  body: "",
});

/** JSON strings are valid YAML, so nothing in a title can break the file. */
function toFile(post: PostInput): string {
  const lines = [
    `title: ${JSON.stringify(post.title)}`,
    `excerpt: ${JSON.stringify(post.excerpt)}`,
    `date: ${JSON.stringify(post.date)}`,
    `tags: ${JSON.stringify(post.tags)}`,
    ...(post.draft ? ["draft: true"] : []),
  ];
  return `---\n${lines.join("\n")}\n---\n\n${post.body.trim()}\n`;
}

export function PostEditor({ writable, existing }: PostEditorProps) {
  const router = useRouter();
  const [post, setPost] = useState<PostInput>(() => existing ?? blank());
  const [tagText, setTagText] = useState(() => post.tags.join(", "));
  const [ownSlug, setOwnSlug] = useState(Boolean(existing));
  const [saved, setSaved] = useState(() => JSON.stringify(post));
  const [revision, setRevision] = useState(existing?.revision ?? "");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ kind: "busy" | "done" | "error"; text: string } | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");

  const preview = useDeferredValue(post.body);
  const words = useMemo(() => preview.split(/\s+/).filter(Boolean).length, [preview]);
  const dirty = JSON.stringify(post) !== saved;
  const missing = missingForPublish(post);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change(values: Partial<PostInput>) {
    setPost((current) => ({ ...current, ...values }));
    setStatus((current) => (current?.kind === "busy" ? current : null));
    setFields((current) =>
      Object.fromEntries(Object.entries(current).filter(([name]) => !(name in values))),
    );
  }

  function check(): PostInput | null {
    const parsed = postInput.safeParse(post);
    if (parsed.success) return parsed.data;
    const problems = fieldErrors(parsed.error);
    setFields(problems);
    setStatus({ kind: "error", text: Object.values(problems)[0] ?? "Some details need fixing." });
    return null;
  }

  function download() {
    const ready = check();
    if (!ready) return;
    const url = URL.createObjectURL(new Blob([toFile(ready)], { type: "text/markdown" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `${ready.slug}.md` });
    link.click();
    URL.revokeObjectURL(url);
    setSaved(JSON.stringify(post));
    setStatus({ kind: "done", text: "Downloaded. Commit it to content/blogs to publish." });
  }

  async function save() {
    if (!writable) return download();
    const ready = check();
    if (!ready || status?.kind === "busy") return;
    setStatus({ kind: "busy", text: "Saving" });
    const { slug, ...rest } = ready;
    try {
      const response = await fetch(existing ? `/api/admin/posts/${slug}` : "/api/admin/posts", {
        method: existing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(existing ? { ...rest, revision } : ready),
      });
      const result = (await response.json()) as AdminResponse<{ revision: string }>;
      if (!result.ok) {
        setFields(result.fields ?? {});
        setStatus({ kind: "error", text: result.message });
        return;
      }
      setSaved(JSON.stringify(post));
      setRevision(result.revision);
      setStatus({ kind: "done", text: "Saved" });
      if (existing) router.refresh();
      else router.replace(`/admin/edit/${slug}`);
    } catch {
      setStatus({ kind: "error", text: "The server didn't answer, so this isn't saved yet. Try again." });
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      void save();
    }
  }

  const invalid = (name: keyof PostInput) =>
    fields[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};
  const problem = (name: keyof PostInput) =>
    fields[name] ? (
      <p id={`${name}-error`} className="field-error">
        {fields[name]}
      </p>
    ) : null;

  return (
    <div onKeyDown={onKeyDown}>
      <div className="admin-tools">
        <Link href="/admin" className="btn btn-quiet btn-sm -ml-3">
          <ArrowLeft size={16} aria-hidden="true" /> All articles
        </Link>
        <p role="status" className={cn("ml-auto text-small", status?.kind === "error" ? "text-red" : "text-fg-3")}>
          {status?.text ?? (dirty ? "Unsaved changes" : "")}
        </p>
        <button type="button" className="btn btn-solid btn-sm" onClick={save} disabled={status?.kind === "busy"}>
          {status?.kind === "busy" ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
          {writable ? null : <Download size={16} aria-hidden="true" />}
          {writable ? "Save" : "Download file"}
        </button>
      </div>

      {writable ? null : <ReadOnlyNotice />}
      <h1 className="sr-only">{existing ? `Edit ${existing.title}` : "New article"}</h1>

      <div className="grid gap-x-6 gap-y-5 md:grid-cols-6">
        <div className="md:col-span-6">
          <label htmlFor="title" className="field-label">
            Title
          </label>
          <input
            id="title"
            className="field text-lead"
            value={post.title}
            onChange={(event) =>
              change({
                title: event.target.value,
                ...(ownSlug ? {} : { slug: slugify(event.target.value) }),
              })
            }
            {...invalid("title")}
          />
          {problem("title")}
        </div>
        <div className="md:col-span-6">
          <label htmlFor="excerpt" className="field-label">
            Summary <span className="font-normal text-fg-3">{post.excerpt.length} of about 160 characters</span>
          </label>
          <textarea
            id="excerpt"
            rows={3}
            className="field min-h-0"
            value={post.excerpt}
            onChange={(event) => change({ excerpt: event.target.value })}
            {...invalid("excerpt")}
          />
          {problem("excerpt")}
        </div>
        <div className="md:col-span-3">
          <label htmlFor="slug" className="field-label">
            Address <span className="font-normal text-fg-3">/blog/</span>
          </label>
          <input
            id="slug"
            className="field"
            value={post.slug}
            readOnly={Boolean(existing)}
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => {
              setOwnSlug(event.target.value !== "");
              change({ slug: event.target.value });
            }}
            {...invalid("slug")}
          />
          {problem("slug")}
        </div>
        <div className="md:col-span-1">
          <label htmlFor="date" className="field-label">
            Date
          </label>
          <input
            id="date"
            type="date"
            className="field"
            value={post.date}
            onChange={(event) => change({ date: event.target.value })}
            {...invalid("date")}
          />
          {problem("date")}
        </div>
        <div className="md:col-span-2">
          <label htmlFor="tags" className="field-label">
            Tags <span className="font-normal text-fg-3">separated by commas</span>
          </label>
          <input
            id="tags"
            className="field"
            value={tagText}
            onChange={(event) => {
              setTagText(event.target.value);
              change({ tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) });
            }}
            {...invalid("tags")}
          />
          {problem("tags")}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-[var(--accent)]"
            checked={post.draft}
            onChange={(event) => change({ draft: event.target.checked })}
          />
          Keep as a draft
        </label>
        <p className="text-small text-fg-3">
          {post.draft
            ? "Readers can't see drafts."
            : missing.length
              ? `Stays hidden until it has ${missing.join(", ")}.`
              : "Saving makes this public."}
        </p>
        <p className="ml-auto text-small text-fg-3">
          {words.toLocaleString("en-IN")} words, {readingMinutes(preview)} min read
        </p>
      </div>

      <div className="admin-tabs" role="group" aria-label="Editor view">
        {(["write", "preview"] as const).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name === "write" ? "Write" : "Preview"}
          </button>
        ))}
      </div>
      <div className="admin-panes" data-tab={tab}>
        <div className="admin-write">
          <label htmlFor="body" className="field-label">
            Article <span className="font-normal text-fg-3">in Markdown</span>
          </label>
          <textarea
            id="body"
            className="field"
            value={post.body}
            onChange={(event) => change({ body: event.target.value })}
            {...invalid("body")}
          />
          {problem("body")}
        </div>
        <section className="admin-preview" aria-label="Preview">
          <p className="field-label" aria-hidden="true">
            Preview
          </p>
          <div className="prose" tabIndex={0} role="region" aria-label="Article preview">
            {preview.trim() ? (
              <Markdown remarkPlugins={[remarkGfm]}>{preview}</Markdown>
            ) : (
              <p className="text-fg-3">What you write appears here.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
