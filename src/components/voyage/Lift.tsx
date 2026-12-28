import { type StopId, stops } from "@/components/world/poses";

const floors: readonly { id: StopId; href: string; name: string }[] = [
  { id: "gold", href: "#gold", name: "Gold" },
  { id: "silver", href: "#silver", name: "Silver" },
  { id: "bronze", href: "#bronze", name: "Bronze" },
  { id: "shore", href: "#top", name: "Lake" },
];

/** The house as a small plan at the edge of the window: where you are, and where else you can go. */
export function Lift() {
  return (
    <nav className="lift no-print" aria-label="Floors">
      {floors.map(({ id, href, name }) => (
        <a key={id} href={href} data-lift={id}>
          <span>{name}</span>
        </a>
      ))}
      <i aria-hidden="true" />
    </nav>
  );
}

/** Height of the car in the shaft at each stop, 0 to 1. It is outside at both ends. */
const heights: Record<StopId, number> = { shore: 0, lake: 0, bronze: 0.17, silver: 0.5, gold: 0.83, out: 1 };

/** Written straight to the page, because it changes with every pixel of scrolling. */
export function moveLift(house: HTMLElement, at: number): void {
  const lift = house.querySelector<HTMLElement>(".lift");
  if (!lift) return;
  const from = Math.min(stops.length - 1, Math.floor(at));
  const to = Math.min(stops.length - 1, from + 1);
  const [low, high] = [heights[stops[from]!], heights[stops[to]!]];
  lift.style.setProperty("--car", (low + (high - low) * Math.max(0, (at - from) * 2 - 1)).toFixed(3));
  // Halfway between two floors the next one takes over
  const here = stops[Math.min(stops.length - 1, Math.floor(at + 0.24))]!;
  for (const link of lift.querySelectorAll<HTMLElement>("a")) {
    if (link.dataset.lift === here) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
