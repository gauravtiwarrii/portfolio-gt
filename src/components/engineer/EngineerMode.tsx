"use client";

import { ChevronRight, FileCode, FileJson, FileText, GitBranch, Network, PanelBottom, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { ViewSwitch } from "@/components/layout/ViewSwitch";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ArchitectureDiagram } from "@/components/projects/ArchitectureDiagram";
import { Terminal } from "@/components/terminal/Terminal";
import { CopyButton } from "@/components/ui/CopyButton";
import { Logo } from "@/components/ui/Logo";
import { profile, resumes } from "@/data/profile";
import { toggleTheme } from "@/hooks/use-preferences";
import type { Effect } from "@/lib/engineer/terminal";
import type { EngineerFile } from "@/lib/engineer/types";
import { formatDay } from "@/lib/format";

function FileIcon({ name }: { name: string }) {
  const Icon = name.endsWith(".json") ? FileJson : name.endsWith(".ts") ? FileCode : name.endsWith(".diagram") ? Network : FileText;
  return <Icon size={15} aria-hidden="true" className="flex-none text-fg-3" />;
}

interface EngineerModeProps {
  files: EngineerFile[];
  lastPush: string | null;
}

export function EngineerMode({ files, lastPush }: EngineerModeProps) {
  const router = useRouter();
  const editor = useRef<HTMLDivElement>(null);
  const [tabs, setTabs] = useState<string[]>(["about.md", "projects/pylake/architecture.diagram", "experience.json"]);
  const [active, setActive] = useState("about.md");
  const [terminal, setTerminal] = useState(true);
  const paths = useMemo(() => files.map((file) => file.path), [files]);
  const file = files.find((item) => item.path === active);

  const folders = useMemo(() => {
    const groups = new Map<string, EngineerFile[]>();
    for (const item of files) {
      const parts = item.path.split("/");
      if (parts.length === 3) groups.set(parts[1]!, [...(groups.get(parts[1]!) ?? []), item]);
    }
    return [...groups];
  }, [files]);
  const rootFiles = files.filter((item) => !item.path.includes("/"));

  const open = useCallback((path: string) => {
    setTabs((current) => (current.includes(path) ? current : [...current, path]));
    setActive(path);
    editor.current?.scrollTo({ top: 0, left: 0 });
  }, []);

  function close(path: string) {
    const index = tabs.indexOf(path);
    const rest = tabs.filter((tab) => tab !== path);
    setTabs(rest);
    if (path === active) setActive(rest[Math.min(index, rest.length - 1)] ?? "");
  }

  const onEffect = useCallback(
    (effect: Effect) => {
      if (effect.type === "open") open(effect.path);
      else if (effect.type === "theme") toggleTheme();
      else if (effect.type === "exit") router.push("/");
      else if (effect.type === "download") {
        const link = document.createElement("a");
        link.href = effect.href;
        link.download = effect.href.slice(1);
        link.click();
      }
    },
    [open, router],
  );

  const fileButton = (item: EngineerFile) => (
    <button type="button" className="tree-file" aria-current={item.path === active ? "true" : undefined} onClick={() => open(item.path)}>
      <FileIcon name={item.name} />
      {item.name}
    </button>
  );

  return (
    <div className="ide">
      <header className="ide-top">
        <Link href="/" className="nav-brand" aria-label="Gaurav Tiwari, back to the portfolio">
          <Logo className="size-5" />
          <span className="hidden sm:inline">{profile.name}</span>
        </Link>
        <ViewSwitch />
        <div className="flex items-center justify-self-end">
          <ThemeToggle />
          <Link href="/" className="btn btn-line btn-sm ml-1.5 max-sm:hidden" aria-label="Exit Engineer Mode">
            Exit
          </Link>
        </div>
      </header>

      <nav className="ide-tree" aria-label="Files">
        <p>gaurav-tiwari</p>
        <ul>
          {rootFiles.slice(0, 4).map((item) => (
            <li key={item.path}>{fileButton(item)}</li>
          ))}
          <li>
            <details open>
              <summary className="tree-file">
                <ChevronRight size={15} aria-hidden="true" className="tree-chevron" /> projects
              </summary>
              <ul>
                {folders.map(([name, items]) => (
                  <li key={name}>
                    <details open={name === "pylake"}>
                      <summary className="tree-file">
                        <ChevronRight size={15} aria-hidden="true" className="tree-chevron" /> {name}
                      </summary>
                      <ul>
                        {items.map((item) => (
                          <li key={item.path}>{fileButton(item)}</li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
              </ul>
            </details>
          </li>
          {rootFiles.slice(4).map((item) => (
            <li key={item.path}>{fileButton(item)}</li>
          ))}
        </ul>
      </nav>

      <main className="ide-main" id="main">
        <h1 className="sr-only">Engineer Mode: {profile.name}&apos;s portfolio as a code editor</h1>
        <label className="ide-picker">
          <span className="sr-only">Open a file</span>
          <select value={active} onChange={(event) => open(event.target.value)}>
            {active ? null : <option value="">Choose a file</option>}
            {files.map((item) => (
              <option key={item.path} value={item.path}>
                {item.path}
              </option>
            ))}
          </select>
        </label>
        <div className="ide-tabs" role="group" aria-label="Open files">
          {tabs.map((path) => {
            const name = path.split("/").pop() ?? path;
            const parent = path.split("/").at(-2);
            const label = parent ? `${parent}/${name}` : name;
            return (
              <div key={path} className="ide-tab" data-active={path === active ? "" : undefined}>
                <button type="button" aria-current={path === active ? "true" : undefined} onClick={() => setActive(path)}>
                  <FileIcon name={name} /> {label}
                </button>
                <button type="button" aria-label={`Close ${label}`} onClick={() => close(path)}>
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        <div ref={editor} className="ide-editor" tabIndex={0} role="region" aria-label={file ? file.path : "No file open"}>
          {file?.kind === "code" ? (
            <>
              <CopyButton value={file.source} label={`Copy ${file.name}`} className="btn btn-quiet btn-sm ide-copy">
                Copy
              </CopyButton>
              <div className="ide-code" dangerouslySetInnerHTML={{ __html: file.html }} />
            </>
          ) : file?.kind === "diagram" ? (
            <div className="p-6">
              <h2 className="mb-6 text-heading">{file.diagram.title}</h2>
              <ArchitectureDiagram key={file.path} diagram={file.diagram} />
            </div>
          ) : file?.kind === "resume" ? (
            <div className="grid content-start gap-3 p-6">
              <h2 className="text-heading">Two resumes, one per track</h2>
              <ul className="grid max-w-[30rem] gap-2">
                {resumes.map((resume) => (
                  <li key={resume.id}>
                    <a href={resume.href} className="chat-suggestion block">
                      <span className="block font-medium">{resume.label}</span>
                      <span className="text-small text-fg-3">{resume.description}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="p-6 text-fg-3">No file open. Pick one from the list, or type ls in the terminal.</p>
          )}
        </div>

        <section className="ide-panel" data-open={terminal ? "" : undefined} aria-label="Terminal">
          <button type="button" className="ide-panel-toggle" aria-expanded={terminal} onClick={() => setTerminal((value) => !value)}>
            <PanelBottom size={15} aria-hidden="true" /> Terminal
          </button>
          <div hidden={!terminal} className="ide-panel-body">
            <Terminal files={paths} onEffect={onEffect} />
          </div>
        </section>
      </main>

      <footer className="ide-status">
        <a href={profile.links.github} className="flex items-center gap-1.5">
          <GitBranch size={13} aria-hidden="true" /> main
        </a>
        {lastPush ? (
          <span className="hidden sm:inline">
            Last push to {profile.currently.repo}: <time dateTime={lastPush}>{formatDay(lastPush)}</time>
          </span>
        ) : null}
        <span className="ml-auto">{file?.label ?? ""}</span>
        <span className="hidden sm:inline">UTF-8</span>
      </footer>
    </div>
  );
}
