import { ALL_RULES, bronzeOrders, toGold, toSilver } from "../../lib/medallion";

/**
 * Every word that stands inside the scene, drawn once on one sheet: labels on
 * the crates and the bars, the sign on the roof and the dates on the jetty. They
 * repeat what the page says next to the picture, so nobody needs to read them here.
 */
const SHEET = { width: 2048, height: 768 } as const;
const CELL = { width: 256, height: 168, columns: 8 } as const;
const DATE = { width: 512, height: 128, columns: 4 } as const;

export interface Words {
  canvas: HTMLCanvasElement;
  /** Corner and size of each label, in the order scripts/lakehouse/scene.mjs hangs them. 0 to 1. */
  labels: number[][];
  sign: number[];
  /** Corner and size of the first date, then how many there are to a row and in all. */
  dates: { tile: number[]; columns: number; count: number };
  /** The chart in the gold room: first bar, distance between bars, foot and middle of the front, then the heights. */
  bars: { at: number[]; heights: number[] };
}

const money = new Intl.NumberFormat("en-IN");
const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => `${Number(iso.slice(8))} ${month[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

export function drawWords(family: string, name: string, dates: readonly string[]): Words {
  const canvas = document.createElement("canvas");
  const tall = SHEET.height + Math.ceil(dates.length / DATE.columns) * DATE.height;
  Object.assign(canvas, { width: SHEET.width, height: tall });
  const ink = canvas.getContext("2d", { willReadFrequently: true })!;
  ink.fillRect(0, 0, SHEET.width, tall);
  ink.fillStyle = "#fff";
  ink.textBaseline = "alphabetic";
  const write = (text: string, x: number, y: number, size: number, { weight = 400, stretch = "normal", align = "left" as CanvasTextAlign, room = 1e4 } = {}) => {
    ink.textAlign = align;
    ink.font = `${weight} ${stretch} ${size}px ${family}`;
    const wide = ink.measureText(text).width;
    if (wide > room) ink.font = `${weight} ${stretch} ${(size * room) / wide}px ${family}`;
    ink.fillText(text, x, y);
  };

  const labels: number[][] = [];
  const label = (draw: (x: number, y: number) => void) => {
    const x = (labels.length % CELL.columns) * CELL.width;
    const y = Math.floor(labels.length / CELL.columns) * CELL.height;
    draw(x, y);
    labels.push([x / SHEET.width, y / tall, CELL.width / SHEET.width, CELL.height / tall]);
  };
  const { width: w, height: h } = CELL;

  // As it arrived: every shop writes its orders in its own way
  for (const [i, order] of bronzeOrders.entries())
    label((x, y) => {
      write(order.id, x + 16, y + 50, 44, { weight: 500 });
      write(order.date, x + 16, y + 84, 27);
      write(order.city, x + 16, y + 114, 27);
      write(order.amount || "–", x + 16, y + 148, 32, { weight: 500 });
      // A bar code, different for every line
      for (let bar = 0, left = 0; left < 74; bar++) {
        const wide = 2 + ((i * 7 + bar * 5 + Number(order.id) * (bar + 3)) % 4);
        if (bar % 2 === 0) ink.fillRect(x + 164 + left, y + 98, wide, 50);
        left += wide;
      }
    });
  const orders = toSilver(bronzeOrders, ALL_RULES);
  for (const order of orders.filter((row) => !row.rejected))
    label((x, y) => {
      write(order.city, x + 18, y + 58, 46, { weight: 500 });
      write(day(order.date), x + 18, y + 98, 28);
      write(`₹${money.format(order.value)}`, x + 18, y + 142, 36, { weight: 500 });
      write(order.id, x + w - 18, y + 142, 24, { align: "right" });
    });
  for (const order of orders.filter((row) => row.rejected))
    label((x, y) => {
      write(order.rejected!, x + 18, y + 66, 50, { weight: 500, room: w - 36 });
      write(`Order ${order.id}`, x + 18, y + 108, 28);
      write("Set aside", x + 18, y + 142, 28);
    });
  const totals = toGold(orders).toSorted((a, b) => a.revenue - b.revenue);
  for (const { city, revenue } of totals)
    label((x, y) => {
      write(city, x + w / 2, y + 66, 48, { align: "center" });
      write(`₹${money.format(revenue)}`, x + w / 2, y + 128, 64, { weight: 600, align: "center", room: w - 24 });
    });

  const top = h * 3 + 10;
  write(name, SHEET.width / 2, top + 188, 236, { weight: 600, stretch: "expanded", align: "center", room: SHEET.width - 24 });
  for (const [i, date] of dates.entries()) {
    const [x, y] = [(i % DATE.columns) * DATE.width, SHEET.height + Math.floor(i / DATE.columns) * DATE.height];
    write(date, x + DATE.width / 2, y + 104, 122, { weight: 500, align: "center", room: DATE.width - 28 });
  }

  // The same sums as in scene.mjs: a metre for every thousand rupees
  const bars = { at: [5.25 - ((totals.length - 1) / 2) * 1.95, 1.95, 8.7, 1.4], heights: [0, 1, 2].map((i) => (totals[i]?.revenue ?? 0) / 1000) };
  return {
    canvas,
    labels,
    sign: [0, top / tall, 1, 250 / tall],
    dates: { tile: [0, SHEET.height / tall, DATE.width / SHEET.width, DATE.height / tall], columns: DATE.columns, count: dates.length },
    bars,
  };
}
