import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import bronzeMorning from "@/assets/house/bronze-morning.webp";
import bronzeNight from "@/assets/house/bronze-night.webp";
import goldMorning from "@/assets/house/gold-morning.webp";
import goldNight from "@/assets/house/gold-night.webp";
import silverMorning from "@/assets/house/silver-morning.webp";
import silverNight from "@/assets/house/silver-night.webp";
import { ALL_RULES, bronzeOrders, toGold, toSilver } from "@/lib/medallion";

const rupees = new Intl.NumberFormat("en-IN");
const totals = toGold(toSilver(bronzeOrders, ALL_RULES)).map(({ city, revenue }) => `${city} ₹${rupees.format(revenue)}`);

/**
 * The words along the way through the house. They follow the sample orders in
 * lib/medallion.ts, and so do the crates, boxes and bars in the picture. A test
 * checks that the counts here still match.
 */
interface Floor {
  id: string;
  name: string;
  lead: string;
  body: string;
  proof: React.ReactNode;
  /** What the picture shows, for people who can't see it. */
  picture: string;
  night: StaticImageData;
  morning: StaticImageData;
}

const floors: readonly Floor[] = [
  {
    id: "bronze",
    name: "Bronze",
    lead: "Kept exactly as it arrived.",
    body: "Eight orders from three cities. The dates come in three styles, one order is there twice and one has no amount. If a later step goes wrong, it can start again from here.",
    proof: (
      <>
        <Link href="/projects/real-time-retail-data-pipeline" className="link">
          My retail pipeline
        </Link>{" "}
        replays failed loads from a layer like this.
      </>
    ),
    picture: "Wooden crates stacked under bare bulbs. The ones in front carry labels with order numbers, dates and amounts.",
    night: bronzeNight,
    morning: bronzeMorning,
  },
  {
    id: "silver",
    name: "Silver",
    lead: "Checked, and written one way.",
    body: "Five orders pass. A repeat, a negative amount and a missing one are set aside with the reason on the label, so nothing disappears quietly.",
    proof: (
      <>
        <a href="#refinery" className="link">
          Switch a rule off
        </a>{" "}
        and see what it was protecting.
      </>
    ),
    picture: "A bright room lined with even shelves. Five white boxes with tidy labels stand in a row on a bench, three crates wait beside it.",
    night: silverNight,
    morning: silverMorning,
  },
  {
    id: "gold",
    name: "Gold",
    lead: "Three numbers someone can act on.",
    body: `${totals.slice(0, -1).join(", ")} and ${totals.at(-1)}. A dashboard, a model or an AI assistant can read this without asking what it means.`,
    proof: (
      <>
        <Link href="/projects/pylake" className="link">
          PyLake
        </Link>{" "}
        builds all three floors from a file you give it.
      </>
    ),
    picture: "A dark, quiet room with three golden bars of different heights, one for each city's total.",
    night: goldNight,
    morning: goldMorning,
  },
];

/** The way through the house, one stop after another. */
export function Floors() {
  return (
    <section id="floors" className="floors" aria-labelledby="floors-title">
      <div className="stop" data-stop="lake">
        <div className="stop-label">
          <h2 id="floors-title" className="text-title">
            Eight orders are coming in over the water.
          </h2>
          <p>Follow them through the house: raw in Bronze, clean in Silver, useful in Gold.</p>
          <Link href="/#work" className="go">
            Skip to my work
          </Link>
        </div>
      </div>
      {floors.map(({ id, name, lead, body, proof, picture, night, morning }) => (
        <div key={id} id={id} className="stop" data-stop={id} data-metal={id}>
          <div className="stop-still">
            <Image src={night} alt={picture} sizes="(min-width: 60rem) 60vw, 100vw" data-time="night" />
            <Image src={morning} alt={picture} sizes="(min-width: 60rem) 60vw, 100vw" data-time="morning" />
          </div>
          <div className="stop-label">
            <h3 className="text-display" tabIndex={-1}>
              {name}
            </h3>
            <p className="stop-lead">{lead}</p>
            <p>{body}</p>
            <p>{proof}</p>
          </div>
        </div>
      ))}
      <div className="stop" data-stop="out" aria-hidden="true" />
    </section>
  );
}
