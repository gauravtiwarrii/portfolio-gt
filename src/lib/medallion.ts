/**
 * The bronze-to-gold demo. These are ordinary functions over a small sample,
 * run in the visitor's browser. Nothing is precomputed, so switching a rule off
 * shows what that rule was protecting.
 */
export interface RawOrder {
  id: string;
  date: string;
  city: string;
  amount: string;
}

export interface SilverOrder extends RawOrder {
  row: number;
  value: number;
  /** Why the row was left out. Kept rows have none. */
  rejected?: string;
  /** Fields a rule rewrote. */
  changed: readonly (keyof RawOrder)[];
}

export interface GoldRow {
  city: string;
  orders: number;
  revenue: number;
}

export const RULES = [
  {
    id: "text",
    label: "Tidy city names",
    why: "Trims spaces and fixes case, so one city is one group.",
    without: "Pune is now three cities, because of a space and a small letter.",
  },
  {
    id: "dates",
    label: "Parse dates",
    why: "Turns three date styles into one.",
    without: "City totals still look right, but Silver holds three date styles. A report by day would be wrong.",
  },
  {
    id: "duplicates",
    label: "Drop repeats",
    why: "Keeps the first copy of an order ID.",
    without: "Order 1002 counts twice, so Pune gains ₹890 it never earned.",
  },
  {
    id: "amounts",
    label: "Check amounts",
    why: "Rejects missing and negative values.",
    without: "A −400 typo is taken off Delhi's total, and an empty amount passes as zero.",
  },
] as const;

export type RuleId = (typeof RULES)[number]["id"];
export type Rules = Readonly<Record<RuleId, boolean>>;

export const ALL_RULES: Rules = { text: true, dates: true, duplicates: true, amounts: true };

export const bronzeOrders: readonly RawOrder[] = [
  { id: "1001", date: "2026-11-03", city: " Pune", amount: "1,250" },
  { id: "1002", date: "03/11/2026", city: "pune", amount: "890" },
  { id: "1002", date: "03/11/2026", city: "pune", amount: "890" },
  { id: "1003", date: "2026-11-04", city: "Delhi ", amount: "-400" },
  { id: "1004", date: "4 Nov 2026", city: "DELHI", amount: "2,100" },
  { id: "1005", date: "2026-11-05", city: "Jaipur", amount: "" },
  { id: "1006", date: "05/11/2026", city: "jaipur ", amount: "640" },
  { id: "1007", date: "2026-11-05", city: "Pune", amount: "310" },
];

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Accepts 2026-11-03, 03/11/2026 (day first) and 3 Nov 2026. Impossible dates are refused. */
export function parseDate(value: string): string | null {
  const text = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const slashed = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const worded = /^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})$/.exec(text);

  if (iso) return realDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  if (slashed) return realDate(Number(slashed[3]), Number(slashed[2]), Number(slashed[1]));
  if (worded) return realDate(Number(worded[3]), MONTHS.indexOf(worded[2]!.toLowerCase()) + 1, Number(worded[1]));
  return null;
}

/** 31 February rolls over to March in JavaScript, so check that nothing moved. */
function realDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const same = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return same ? date.toISOString().slice(0, 10) : null;
}

/** " new delhi" becomes "New Delhi". */
export function tidyText(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function toSilver(rows: readonly RawOrder[], rules: Rules = ALL_RULES): SilverOrder[] {
  const seen = new Set<string>();

  return rows.map((raw, row) => {
    const changed: (keyof RawOrder)[] = [];
    let { city, date } = raw;
    let rejected: string | undefined;

    if (rules.text) {
      city = tidyText(raw.city);
      if (city !== raw.city) changed.push("city");
    }
    if (rules.dates) {
      const parsed = parseDate(raw.date);
      if (!parsed) rejected = "Unreadable date";
      else if (parsed !== raw.date) {
        date = parsed;
        changed.push("date");
      }
    }

    const value = Number(raw.amount.replace(/,/g, ""));
    if (rules.amounts && !rejected) {
      if (raw.amount.trim() === "") rejected = "No amount";
      else if (!Number.isFinite(value)) rejected = "Not a number";
      else if (value < 0) rejected = "Negative";
    }
    if (rules.duplicates && !rejected) {
      if (seen.has(raw.id)) rejected = "Repeat";
      seen.add(raw.id);
    }

    return { ...raw, row, city, date, value: Number.isFinite(value) ? value : 0, rejected, changed };
  });
}

export function toGold(rows: readonly SilverOrder[]): GoldRow[] {
  const groups = new Map<string, GoldRow>();
  for (const row of rows) {
    if (row.rejected) continue;
    const group = groups.get(row.city) ?? { city: row.city, orders: 0, revenue: 0 };
    group.orders += 1;
    group.revenue += row.value;
    groups.set(row.city, group);
  }
  return [...groups.values()].sort((a, b) => b.revenue - a.revenue || a.city.localeCompare(b.city));
}
