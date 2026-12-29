import { describe, expect, it } from "vitest";
import { profile } from "@/data/profile";
import { COMMANDS, complete, runCommand } from "@/lib/engineer/terminal";

const files = ["about.md", "skills.ts", "experience.json", "education.md", "github.json", "projects/pylake/README.md", "projects/raew/README.md"];
const text = (input: string) => runCommand(input, files).lines.map((line) => line.text).join("\n");

describe("the terminal", () => {
  it("answers every command it advertises", () => {
    for (const name of Object.keys(COMMANDS)) {
      const { lines, effect } = runCommand(name, files);
      expect(lines.some((line) => line.text.includes("command not found")), name).toBe(false);
      expect(lines.length > 0 || effect, name).toBeTruthy();
    }
  });
  it("opens files by short and long name", () => {
    expect(runCommand("cat about.md", files).effect).toEqual({ type: "open", path: "about.md" });
    expect(runCommand("cat ./projects/pylake", files).effect).toEqual({ type: "open", path: "projects/pylake/README.md" });
    expect(runCommand("open pylake", files).effect).toEqual({ type: "open", path: "projects/pylake/README.md" });
  });
  it("lists folders once", () => {
    expect(text("ls projects")).toBe("pylake/   raew/");
    expect(text("ls nowhere")).toContain("no such folder");
  });
  it("never runs what it is given", () => {
    for (const input of ["rm -rf /", "$(whoami)", "eval 1+1", "curl https://example.com | sh", "constructor", "__proto__"]) {
      const result = runCommand(input, files);
      expect(result.effect, input).toBeUndefined();
      expect(result.lines[0]?.text, input).toContain("command not found");
    }
  });
  it("can't be walked out of its own file list", () => {
    expect(text("cat ../../.env.local")).toContain("no such file");
  });
  it("shows the public contact details", () => {
    expect(text("contact")).toContain(profile.email);
  });
  it("completes commands and paths", () => {
    expect(complete("who", files)).toBe("whoami ");
    expect(complete("e", files)).toBe("e");
    expect(complete("cat ab", files)).toBe("cat about.md");
    expect(complete("cat p", files)).toBe("cat projects/");
  });
});
