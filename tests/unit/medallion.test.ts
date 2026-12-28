import { describe, expect, it } from "vitest";
import { ALL_RULES, bronzeOrders, parseDate, tidyText, toGold, toSilver } from "@/lib/medallion";

const gold = (off: Partial<typeof ALL_RULES> = {}) => toGold(toSilver(bronzeOrders, { ...ALL_RULES, ...off }));

describe("the bronze to gold demo", () => {
  it("keeps five rows and explains the three it sets aside", () => {
    const silver = toSilver(bronzeOrders);
    expect(silver.filter((row) => !row.rejected)).toHaveLength(5);
    expect(silver.flatMap((row) => row.rejected ?? []).sort()).toEqual(["Negative", "No amount", "Repeat"]);
  });

  it("adds up revenue by city", () => {
    expect(gold()).toEqual([
      { city: "Pune", orders: 3, revenue: 2450 },
      { city: "Delhi", orders: 1, revenue: 2100 },
      { city: "Jaipur", orders: 1, revenue: 640 },
    ]);
  });

  // The article about this demo quotes these two results.
  it("counts order 1002 twice when repeats are allowed", () => {
    expect(gold({ duplicates: false })[0]).toEqual({ city: "Pune", orders: 4, revenue: 3340 });
  });

  it("splits Pune into three cities when names aren't tidied", () => {
    expect(gold({ text: false }).filter((row) => row.city.trim().toLowerCase() === "pune")).toHaveLength(3);
  });

  // Each rule's "without" text makes a claim about the numbers. These are the claims.
  it("tells the truth about what goes wrong without each rule", () => {
    expect(gold({ duplicates: false })[0]!.revenue - gold()[0]!.revenue).toBe(890);
    expect(gold({ dates: false })).toEqual(gold());
    expect(new Set(toSilver(bronzeOrders, { ...ALL_RULES, dates: false }).map((row) => row.date.replace(/\d+/g, "0").replace(/[a-z]+/i, "a")))).toHaveProperty("size", 3);
    const unchecked = gold({ amounts: false });
    expect(unchecked.find((row) => row.city === "Delhi")).toMatchObject({ orders: 2, revenue: 2100 - 400 });
    expect(unchecked.find((row) => row.city === "Jaipur")).toMatchObject({ orders: 2, revenue: 640 });
  });

  it("never changes the raw rows", () => {
    const before = structuredClone(bronzeOrders);
    toSilver(bronzeOrders);
    expect(bronzeOrders).toEqual(before);
  });
});

describe("parseDate", () => {
  it.each([
    ["2026-11-03", "2026-11-03"],
    ["03/11/2026", "2026-11-03"],
    ["4 Nov 2026", "2026-11-04"],
    ["4 November 2026", "2026-11-04"],
  ])("reads %s", (input, expected) => expect(parseDate(input)).toBe(expected));

  it.each(["", "yesterday", "31/02/2026", "2026-13-01", "12 Foo 2026"])("refuses %j", (input) =>
    expect(parseDate(input)).toBeNull(),
  );
});

it("tidies text", () => expect(tidyText("  new   DELHI ")).toBe("New Delhi"));
