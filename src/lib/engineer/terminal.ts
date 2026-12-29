import { formatRange, experience } from "@/data/experience";
import { education, profile, resumeFileName, resumes } from "@/data/profile";
import { featuredProjects, projects } from "@/data/projects";
import { coreSkills } from "@/data/skills";

/**
 * A pretend shell. Input is matched against a fixed list and answered from the
 * site's own data. Nothing is evaluated, and nothing leaves the page.
 */
export interface Line {
  text: string;
  href?: string;
  tone?: "dim" | "error" | "accent";
}

export type Effect =
  | { type: "open"; path: string }
  | { type: "clear" }
  | { type: "theme" }
  | { type: "exit" }
  | { type: "download"; href: string; name: string };

export interface Result {
  lines: Line[];
  effect?: Effect;
}

export const COMMANDS: Readonly<Record<string, string>> = {
  help: "List the commands",
  about: "Who I am",
  skills: "What I work with",
  projects: "The four main projects",
  experience: "Where I've worked",
  education: "What I'm studying",
  github: "My GitHub profile",
  contact: "How to reach me",
  resume: "Download a resume: resume data, resume software",
  ls: "List files, for example: ls projects",
  cat: "Open a file, for example: cat about.md",
  whoami: "Who is asking?",
  theme: "Switch between dark and light",
  clear: "Clear the screen",
  exit: "Back to the portfolio",
};

const line = (text: string, extra?: Omit<Line, "text">): Line => ({ text, ...extra });
const pad = (text: string, width: number) => text.padEnd(width, " ");

export function runCommand(input: string, files: readonly string[]): Result {
  const [name = "", ...args] = input.trim().split(/\s+/);
  const command = name.toLowerCase();
  const argument = args.join(" ").replace(/^\.\//, "").replace(/\/+$/, "");

  switch (command) {
    case "":
      return { lines: [] };
    case "help":
      return { lines: Object.entries(COMMANDS).map(([key, text]) => line(`${pad(key, 12)}${text}`)) };
    case "about":
      return {
        lines: [line(`${profile.name}, ${profile.role}`), line(profile.summary), line(`Based in ${profile.location.current}.`)],
        effect: { type: "open", path: "about.md" },
      };
    case "whoami":
      return { lines: [line("visitor"), line("You're the guest here. Type about to see who I am.", { tone: "dim" })] };
    case "skills":
      return {
        lines: [line(coreSkills.map((skill) => skill.name).join(", ")), line("Full list opened in skills.ts", { tone: "dim" })],
        effect: { type: "open", path: "skills.ts" },
      };
    case "projects":
      return {
        lines: [
          ...featuredProjects.map((project) =>
            line(`${pad(project.name, 12)}${project.tagline}`, { href: `/projects/${project.slug}` }),
          ),
          line(`${projects.length} in total`, { href: "/projects", tone: "accent" }),
        ],
      };
    case "experience":
      return {
        lines: experience.flatMap((entry) =>
          entry.roles.map((role) => line(`${formatRange(role.start, role.end)}  ${role.title}, ${entry.organization}`)),
        ),
        effect: { type: "open", path: "experience.json" },
      };
    case "education":
      return {
        lines: [
          line(`${education.degree}, ${education.specialization}`),
          line(`${education.institution}, ${education.start} to ${education.end}`),
        ],
        effect: { type: "open", path: "education.md" },
      };
    case "github":
      return {
        lines: [line(profile.links.github, { href: profile.links.github }), line("Live numbers opened in github.json", { tone: "dim" })],
        effect: { type: "open", path: "github.json" },
      };
    case "contact":
      return {
        lines: [
          line(profile.email, { href: `mailto:${profile.email}` }),
          line(profile.links.linkedin, { href: profile.links.linkedin }),
          line("Contact form", { href: "/contact", tone: "accent" }),
        ],
      };
    case "resume": {
      const chosen = resumes.find((resume) => argument && resume.id.startsWith(argument.toLowerCase()));
      if (chosen) {
        return { lines: [line(`Downloading: ${chosen.label}`)], effect: { type: "download", href: chosen.href, name: resumeFileName(chosen) } };
      }
      return {
        lines: [
          line("There are two. Type resume data or resume software, or pick one:"),
          ...resumes.map((resume) => line(resume.label, { href: resume.href })),
        ],
      };
    }
    case "ls": {
      const prefix = argument && argument !== "." ? `${argument}/` : "";
      const names = new Set(
        files
          .filter((path) => path.startsWith(prefix))
          .map((path) => {
            const [head = "", ...rest] = path.slice(prefix.length).split("/");
            return rest.length ? `${head}/` : head;
          }),
      );
      return names.size
        ? { lines: [line([...names].join("   "))] }
        : { lines: [line(`ls: ${argument}: no such folder`, { tone: "error" })] };
    }
    case "cat":
    case "open": {
      if (!argument) return { lines: [line(`Which file? Try: ${command} about.md`, { tone: "error" })] };
      const path =
        files.find((file) => file === argument) ??
        files.find((file) => file === `projects/${argument}/README.md` || file === `${argument}/README.md`) ??
        files.find((file) => file.endsWith(`/${argument}`));
      return path
        ? { lines: [line(`Opened ${path}`, { tone: "dim" })], effect: { type: "open", path } }
        : { lines: [line(`${command}: ${argument}: no such file`, { tone: "error" })] };
    }
    case "pwd":
      return { lines: [line("/home/visitor/gaurav-tiwari")] };
    case "theme":
      return { lines: [line("Theme switched")], effect: { type: "theme" } };
    case "clear":
      return { lines: [], effect: { type: "clear" } };
    case "exit":
      return { lines: [line("Back to the portfolio.")], effect: { type: "exit" } };
    case "sudo":
      return { lines: [line("There's no root here, only a portfolio.", { tone: "dim" })] };
    default:
      return { lines: [line(`${name}: command not found. Type help for the list.`, { tone: "error" })] };
  }
}

/** Finishes a command, or a file name after ls, cat or open. */
export function complete(input: string, files: readonly string[]): string {
  const [name = "", ...rest] = input.split(/\s+/);
  if (!rest.length) {
    const matches = Object.keys(COMMANDS).filter((command) => command.startsWith(name.toLowerCase()));
    return name && matches.length === 1 ? `${matches[0]} ` : input;
  }
  if (!["ls", "cat", "open"].includes(name)) return input;
  const partial = rest.join(" ");
  const matches = files.filter((path) => path.startsWith(partial));
  if (!partial || !matches.length) return input;
  if (matches.length === 1) return `${name} ${matches[0]}`;
  let shared = matches[0]!;
  for (const match of matches) while (!match.startsWith(shared)) shared = shared.slice(0, -1);
  return `${name} ${shared}`;
}
