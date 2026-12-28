import { ArrowUpRight } from "lucide-react";

/** Figures copied from the live product page. Update both together. */
const machine = {
  name: "Multi-Speed Heavy Duty Rotavator",
  href: "https://raew.in/products/multi-speed-heavy-duty-rotavator",
  rows: [
    ["Working width", "5, 6, 7 or 8 ft"],
    ["Blades", "36, 42, 48 or 54, L and C type"],
    ["Tractor power", "40 to 75 HP"],
    ["Gearbox", "Multi-speed, heavy duty"],
    ["Transmission", "Side gear drive, boron steel gears"],
    ["Overall weight", "420 to 560 kg"],
    ["Blade material", "High carbon boron steel"],
  ],
} as const;

/** One machine's data sheet, set the way the trade reads it: figures first. */
export function SpecSheet() {
  return (
    <figure className="spec-sheet">
      <figcaption>
        <span className="text-title">{machine.name}</span>
        <span className="text-fg-2">
          Farm machinery is bought on its numbers, so the numbers lead: every machine has a full data sheet and a
          quotation request that already knows which machine you mean.{" "}
          <a href={machine.href} className="link whitespace-nowrap">
            See this one in the catalogue <ArrowUpRight size={15} className="inline" aria-hidden="true" />
          </a>
        </span>
      </figcaption>
      <dl>
        {machine.rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
