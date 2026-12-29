"use client";

import {
  ArrowUpRight,
  Briefcase,
  Code,
  Copy,
  FileDown,
  FileText,
  Folder,
  Home,
  Layers,
  type LucideIcon,
  Mail,
  MessageCircle,
  Search,
  SunMoon,
  User,
  Wind,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { profile, resumeFileName, resumes } from "@/data/profile";
import { projects } from "@/data/projects";
import { useModal } from "@/hooks/use-modal";
import { getMotion, getTheme, toggleMotion, toggleTheme } from "@/hooks/use-preferences";
import { cn } from "@/lib/cn";
import { searchScore } from "@/lib/fuzzy";
import { openOverlay } from "@/lib/overlays";

interface Command {
  id: string;
  label: string;
  group: string;
  icon: LucideIcon;
  /** Extra words people might type. */
  keywords?: string;
  hint?: string;
  href?: string;
  download?: string;
  run?: () => void | Promise<string | void>;
  /** Keep the palette open and show what happened. */
  stay?: boolean;
}

const commands: readonly Command[] = [
  { id: "home", label: "Go to Home", group: "Go to", icon: Home, href: "/", keywords: "start top" },
  { id: "about", label: "About Me", group: "Go to", icon: User, href: "/about", keywords: "bio who profile" },
  { id: "projects", label: "Explore Projects", group: "Go to", icon: Folder, href: "/projects", keywords: "work archive case studies" },
  { id: "pylake", label: "View PyLake", group: "Go to", icon: Layers, href: "/projects/pylake", keywords: "lakehouse flagship data platform duckdb polars parquet fastapi bronze silver gold" },
  { id: "experience", label: "View Experience", group: "Go to", icon: Briefcase, href: "/#experience", keywords: "jobs timeline raew work history" },
  { id: "skills", label: "View Skills", group: "Go to", icon: Zap, href: "/#skills", keywords: "technologies stack tools" },
  { id: "articles", label: "Read Articles", group: "Go to", icon: FileText, href: "/blog", keywords: "blog writing posts" },
  { id: "contact", label: "Contact Me", group: "Go to", icon: Mail, href: "/contact", keywords: "email message hire talk" },
  ...resumes.map((resume) => ({
    id: `resume-${resume.id}`,
    label: `Download Resume: ${resume.short}`,
    group: "Actions",
    icon: FileDown,
    href: resume.href,
    download: resumeFileName(resume),
    keywords: "cv pdf",
  })),
  {
    id: "copy-email",
    label: "Copy Email",
    group: "Actions",
    icon: Copy,
    hint: profile.email,
    stay: true,
    run: async () => {
      try {
        await navigator.clipboard.writeText(profile.email);
        return "Email address copied";
      } catch {
        return `Couldn't copy. The address is ${profile.email}`;
      }
    },
  },
  { id: "ask", label: "Ask Gaurav", group: "Actions", icon: MessageCircle, keywords: "assistant chat question ai", run: () => openOverlay("assistant") },
  { id: "github", label: "Open GitHub", group: "Actions", icon: ArrowUpRight, href: profile.links.github, keywords: "code repositories source" },
  { id: "linkedin", label: "Open LinkedIn", group: "Actions", icon: ArrowUpRight, href: profile.links.linkedin, keywords: "connect network" },
  {
    id: "theme",
    label: "Toggle Theme",
    group: "Preferences",
    icon: SunMoon,
    keywords: "dark light mode colour color appearance",
    stay: true,
    run: async () => {
      toggleTheme();
      await new Promise((resolve) => setTimeout(resolve, 60));
      return `${getTheme() === "dark" ? "Dark" : "Light"} theme on`;
    },
  },
  {
    id: "motion",
    label: "Toggle Reduced Motion",
    group: "Preferences",
    icon: Wind,
    keywords: "animation accessibility",
    stay: true,
    run: async () => {
      toggleMotion();
      return getMotion() === "full" ? "Animations on" : "Animations off";
    },
  },
  { id: "hire", label: "Recruiter View", group: "Views", icon: Briefcase, href: "/hire", keywords: "summary 60 second print hiring" },
  { id: "engineer", label: "Engineer Mode", group: "Views", icon: Code, href: "/engineer", keywords: "terminal editor vscode code" },
  ...projects
    .filter((project) => project.caseStudy && project.slug !== "pylake")
    .map((project) => ({
      id: `project-${project.slug}`,
      label: project.name,
      group: "Case studies",
      icon: Folder,
      href: `/projects/${project.slug}`,
      hint: project.tagline,
      keywords: `${project.fullName ?? ""} ${project.stack.join(" ")}`,
    })),
];

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState("");
  const [wasOpen, setWasOpen] = useState(open);
  useModal(dialog, open, onClose);

  // Every opening starts fresh.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery("");
      setActive(0);
      setStatus("");
    }
  }

  const results = useMemo(() => {
    if (!query.trim()) return commands;
    return commands
      .map((command) => ({ command, score: searchScore(query, command) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 9)
      .map((item) => item.command);
  }, [query]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  async function choose(command: Command | undefined) {
    if (!command) return;
    if (command.run) {
      if (!command.stay) onClose();
      const message = await command.run();
      if (message) setStatus(message);
      return;
    }
    if (!command.href) return;
    onClose();
    if (command.download) {
      const link = document.createElement("a");
      link.href = command.href;
      link.download = command.download;
      link.click();
    } else if (command.href.startsWith("/")) {
      router.push(command.href);
    } else {
      window.location.assign(command.href);
    }
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const last = results.length - 1;
    if (last < 0) return;
    const next = {
      ArrowDown: active >= last ? 0 : active + 1,
      ArrowUp: active <= 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void choose(results[active]);
    }
  }

  const grouped = !query.trim();

  return (
    <dialog ref={dialog} data-modal className="palette-dialog" aria-label="Command palette">
      <div className="sheet palette">
        <div className="palette-input">
          <Search size={18} aria-hidden="true" />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={results[active] ? `${id}-${results[active].id}` : undefined}
            aria-label="Search pages and actions"
            placeholder="Search pages and actions"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
              setStatus("");
            }}
            onKeyDown={onKeyDown}
          />
          <button type="button" className="kbd px-2" onClick={onClose} aria-label="Esc: close the command palette">
            Esc
          </button>
        </div>

        <div ref={list} id={`${id}-list`} role="listbox" aria-label="Results" className="palette-list">
          {results.length ? (
            results.map((command, index) => {
              const Icon = command.icon;
              const heading = grouped && results[index - 1]?.group !== command.group ? command.group : null;
              return (
                <div key={command.id} role="presentation">
                  {heading ? (
                    <p className="palette-group" role="presentation">
                      {heading}
                    </p>
                  ) : null}
                  <div
                    id={`${id}-${command.id}`}
                    role="option"
                    aria-selected={index === active}
                    className={cn("palette-item")}
                    onPointerMove={() => setActive(index)}
                    onClick={() => void choose(command)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span className="flex-none">{command.label}</span>
                    {command.hint ? <span className="palette-hint">{command.hint}</span> : null}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="px-4 py-10 text-center text-fg-2">
              Nothing matches “{query}”.{" "}
              <button
                type="button"
                className="link"
                onClick={() => {
                  onClose();
                  openOverlay("assistant", query);
                }}
              >
                Ask the assistant
              </button>
            </p>
          )}
        </div>

        <footer className="palette-foot">
          <span role="status">{status}</span>
          <span className="palette-keys" aria-hidden="true">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> to move
            <span className="kbd ml-2">↵</span> to choose
          </span>
        </footer>
      </div>
    </dialog>
  );
}
