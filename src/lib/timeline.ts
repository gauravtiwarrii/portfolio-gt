import type { ExperienceEntry, ExperienceRole, Milestone } from "@/types";

/**
 * Lays roles and milestones out like a commit graph, newest first. Lane 0 is my
 * own work and study. Each role runs on a branch beside it for as long as it
 * lasted, so overlapping work looks like overlapping work.
 */
export interface TimelineRow {
  key: string;
  lane: number;
  /** Newest month the row covers, YYYY-MM. */
  at: string;
  role?: ExperienceRole & { entry: ExperienceEntry };
  milestone?: Milestone;
  /** Lanes whose line runs the full height of this row. */
  through: number[];
  /** Lanes that begin here: their branch leaves lane - 1 at the bottom edge. */
  forks: number[];
}

export function buildTimeline(entries: readonly ExperienceEntry[], milestones: readonly Milestone[]): TimelineRow[] {
  const roles = entries.flatMap((entry) =>
    entry.roles.map((role, index) => ({
      key: `${entry.id}-${index}`,
      lane: index + 1,
      at: role.end || "9999-12",
      start: role.start,
      role: { ...role, entry },
    })),
  );
  const rows = [
    ...roles,
    ...milestones.map((milestone) => ({
      key: milestone.title,
      lane: 0,
      at: milestone.date,
      start: milestone.date,
      milestone,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at) || b.lane - a.lane);

  const spans = roles.map((role) => {
    const first = rows.findIndex((row) => row.key === role.key);
    let last = first;
    rows.forEach((row, index) => {
      if (index > first && row.at > role.start) last = index;
    });
    return { lane: role.lane, first, last };
  });

  return rows.map(({ start: _start, ...row }, index) => ({
    ...row,
    through: spans.filter((span) => index > span.first && index <= span.last).map((span) => span.lane),
    forks: spans.filter((span) => index === span.last).map((span) => span.lane),
  }));
}

/** Month a row begins, YYYY-MM. */
export const startOf = ({ role, milestone, at }: TimelineRow): string => role?.start ?? milestone?.date ?? at;

/** The same rows the way they happened, oldest first. */
export function inOrder(entries: readonly ExperienceEntry[], milestones: readonly Milestone[]): TimelineRow[] {
  return buildTimeline(entries, milestones).toSorted((a, b) => startOf(a).localeCompare(startOf(b)) || a.lane - b.lane);
}
