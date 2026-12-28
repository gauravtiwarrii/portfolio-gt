import { describe, expect, it } from "vitest";
import { dateFoot, FIRST_LAMP, HOLD, LAMP_GAP, PATH_LAMPS, stopAt, Walker, wayTo } from "@/components/world/walk";
import { experience, formatMonth, milestones } from "@/data/experience";
import { inOrder, startOf } from "@/lib/timeline";

const stops = inOrder(experience, milestones);
const count = stops.length;

describe("the stops of the résumé", () => {
  it("has every job and every milestone once, oldest first", () => {
    expect(count).toBe(experience.flatMap((entry) => entry.roles).length + milestones.length);
    expect(new Set(stops.map((stop) => stop.key)).size).toBe(count);
    const months = stops.map(startOf);
    expect(months).toEqual(months.toSorted());
  });

  it("can paint a date for each of them", () => {
    for (const stop of stops) expect(formatMonth(startOf(stop))).toMatch(/^[A-Z][a-z]{2} \d{4}$/);
  });

  // More entries than this need a longer jetty in the model, see scripts/lakehouse/scene.mjs
  it("has a lamp for each stop, and some to spare behind the visitor", () => {
    expect(count + 2).toBeLessThanOrEqual(PATH_LAMPS);
  });
});

describe("the way along the jetty", () => {
  it("puts every stop next to its own lamp, the latest one closest to the house", () => {
    for (let stop = 1; stop <= count; stop++) {
      expect((FIRST_LAMP - stopAt(stop, count)) / LAMP_GAP).toBeCloseTo(count + 1 - stop, 9);
      expect(stopAt(stop, count)).toBeLessThan(stopAt(stop + 1, count));
    }
    // The date is painted right behind whoever stands there
    expect(stopAt(1, count) - dateFoot(count)).toBeGreaterThan(1);
    expect(stopAt(1, count) - dateFoot(count)).toBeLessThan(LAMP_GAP);
  });

  it("stays at a stop for a while and only ever goes forward", () => {
    let before = -Infinity;
    for (let at = -0.5; at <= count + 2; at += 0.05) {
      const x = wayTo(at, count);
      expect(x).toBeGreaterThanOrEqual(before);
      before = x;
    }
    for (let stop = 1; stop <= count; stop++) expect(wayTo(stop + HOLD * 0.9, count)).toBe(stopAt(stop, count));
    expect(before).toBe(stopAt(count + 1, count));
  });

  it("follows the scroll and lights the lamps it has passed", () => {
    const walker = new Walker(count);
    walker.tick(0, 2);
    const lit = () => [...walker.lamps].filter((lamp) => lamp > 0.9).length;
    const passed = PATH_LAMPS - (count + 1 - 2);
    expect(walker.person.at[0]).toBe(stopAt(2, count));
    expect(lit()).toBe(passed);
    // Two seconds are enough for the next stop
    for (let i = 0; i < 120; i++) walker.tick(1 / 60, 3);
    expect(walker.person.at[0]).toBeCloseTo(stopAt(3, count), 1);
    expect(walker.person.pace).toBeLessThan(0.1);
    expect(lit()).toBe(passed + 1);
    // Going back in time, they turn around and the lamp goes out again
    for (let i = 0; i < 20; i++) walker.tick(1 / 60, 2);
    expect(Math.cos(walker.person.turn - Math.PI / 2)).toBeLessThan(0);
    for (let i = 0; i < 160; i++) walker.tick(1 / 60, 2);
    expect(lit()).toBe(passed);
  });

  it("doesn't depend on the frame rate", () => {
    const [slow, fast] = [new Walker(count), new Walker(count)];
    for (const walker of [slow, fast]) walker.tick(0, 1);
    for (let i = 0; i < 30; i++) slow.tick(1 / 30, 4);
    for (let i = 0; i < 144; i++) fast.tick(1 / 144, 4);
    expect(Math.abs(slow.person.at[0] - fast.person.at[0])).toBeLessThan(0.6);
  });
});

describe("the signs", () => {
  const windows = [
    { width: 1440, height: 900, spot: [698, 270] },
    { width: 390, height: 844, spot: [20, 300] },
    { width: 1024, height: 768, spot: [538, 250] },
    { width: 2560, height: 1080, spot: [1242, 380] },
  ] as const;

  it.each(windows)("stand where the page put them once the visitor is there, at $width by $height", ({ spot, ...size }) => {
    for (let stop = 1; stop <= count; stop++) {
      const walker = new Walker(count);
      walker.tick(0, stop + HOLD / 2);
      const sign = walker.sign(stop, spot, walker.pose(size), size)!;
      expect(Math.abs(sign.x)).toBeLessThan(0.4);
      expect(Math.abs(sign.y)).toBeLessThan(0.4);
      expect(sign.scale).toBeCloseTo(1, 3);
      expect(sign.shown).toBeGreaterThan(0.99);
      // Nothing shines through the one they are reading
      for (const other of [stop - 1, stop + 1]) {
        if (other < 1 || other > count) continue;
        expect(walker.sign(other, spot, walker.pose(size), size)?.shown ?? 0).toBeLessThan(0.01);
      }
    }
  });

  it("come closer from further away, and leave past the camera", () => {
    const { spot, ...size } = windows[0];
    const seen = [1.5, 1.8, 1.9, 2.2, 2.6, 2.7].map((at) => {
      const walker = new Walker(count);
      walker.tick(0, at);
      return walker.sign(2, spot, walker.pose(size), size);
    });
    const scales = seen.map((sign) => sign?.scale ?? Infinity);
    expect(scales).toEqual(scales.toSorted((a, b) => a - b));
    expect(scales[0]).toBeLessThan(0.7);
    expect(scales[4]).toBeGreaterThan(1.05);
  });
});
