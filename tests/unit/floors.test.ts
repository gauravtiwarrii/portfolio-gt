import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Floors } from "@/components/sections/Floors";
import { bronzeOrders, parseDate, tidyText, toGold, toSilver } from "@/lib/medallion";

vi.mock("next/image", () => ({ default: ({ alt }: { alt: string }) => alt }));

const words = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const word = (count: number) => words[count]!;
const text = renderToStaticMarkup(createElement(Floors))
  .replace(/<[^>]+>/g, " ")
  .replace(/&#x27;/g, "'")
  .replace(/\s+/g, " ")
  .toLowerCase();

/** The way through the house retells the sample orders. If they change, its words have to change too. */
describe("the words along the way", () => {
  const silver = toSilver(bronzeOrders);
  const cities = new Set(bronzeOrders.map((order) => tidyText(order.city)));

  it("counts what arrives in Bronze", () => {
    expect(text).toContain(`${word(bronzeOrders.length)} orders are coming in over the water`);
    expect(text).toContain(`${word(bronzeOrders.length)} orders from ${word(cities.size)} cities`);
    const styles = new Set(bronzeOrders.map((order) => order.date.replace(/\d+/g, "0").replace(/[a-z]+/i, "a")));
    expect(text).toContain(`the dates come in ${word(styles.size)} styles`);
    for (const order of bronzeOrders) expect(parseDate(order.date)).not.toBeNull();
    expect(bronzeOrders.length - new Set(bronzeOrders.map((order) => order.id)).size).toBe(1);
    expect(bronzeOrders.filter((order) => !order.amount.trim())).toHaveLength(1);
  });

  it("counts what passes in Silver, and what doesn't", () => {
    expect(text).toContain(`${word(silver.filter((row) => !row.rejected).length)} orders pass`);
    expect(text).toContain("a repeat, a negative amount and a missing one are set aside");
    expect(silver.flatMap((row) => row.rejected ?? []).toSorted()).toEqual(["Negative", "No amount", "Repeat"]);
  });

  it("reads out the totals in Gold", () => {
    const totals = toGold(silver);
    expect(text).toContain(`${word(totals.length)} numbers someone can act on`);
    for (const { city, revenue } of totals) expect(text).toContain(`${city} ₹${new Intl.NumberFormat("en-IN").format(revenue)}`.toLowerCase());
  });
});
