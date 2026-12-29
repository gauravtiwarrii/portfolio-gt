import type { Diagram } from "@/types";

export type EngineerFile = { path: string; name: string } & (
  | { kind: "code"; language: string; label: string; source: string; html: string }
  | { kind: "diagram"; label: string; diagram: Diagram }
  | { kind: "resume"; label: string }
);
