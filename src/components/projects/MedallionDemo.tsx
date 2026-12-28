"use client";

import { Check, X } from "lucide-react";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ALL_RULES, bronzeOrders, RULES, toGold, toSilver, type RuleId, type Rules } from "@/lib/medallion";

const rupees = new Intl.NumberFormat("en-IN");
/** Makes stray spaces visible, since they are half of the problem. */
const showSpaces = (value: string) => value.replace(/^ | $/g, "·");

/**
 * Bronze to gold on eight sample rows. Every rule is a real function from
 * lib/medallion.ts, so turning one off changes the answer in front of you.
 */
export function MedallionDemo({ heading: Heading = "h4" }: { heading?: "h3" | "h4" }) {
  const id = useId();
  const [rules, setRules] = useState<Rules>(ALL_RULES);
  const silver = useMemo(() => toSilver(bronzeOrders, rules), [rules]);
  const gold = useMemo(() => toGold(silver), [silver]);
  const kept = silver.filter((row) => !row.rejected).length;
  const best = Math.max(1, ...gold.map((row) => row.revenue));
  const off = RULES.filter((rule) => !rules[rule.id]);
  const flow = useRef<HTMLDivElement>(null);

  /* On a phone the three layers are a strip. It takes the keyboard only while it really scrolls. */
  useEffect(() => {
    const strip = flow.current;
    if (!strip) return;
    const watch = new ResizeObserver(() => {
      if (strip.scrollWidth > strip.clientWidth + 1) strip.tabIndex = 0;
      else strip.removeAttribute("tabindex");
    });
    watch.observe(strip);
    return () => watch.disconnect();
  }, []);

  const toggle = (id: RuleId) => {
    setRules((current) => ({ ...current, [id]: !current[id] }));
    // The answer is in Gold, so a strip moves there. Wider layouts have nothing to scroll.
    const strip = flow.current;
    strip?.scrollTo({
      left: strip.scrollWidth,
      behavior: document.documentElement.dataset.motion === "full" ? "smooth" : "auto",
    });
  };

  return (
    <div id="refinery" className="refinery">
      <fieldset className="refinery-rules">
        <legend className="mb-3 text-small text-fg-2">Cleaning rules between Bronze and Silver</legend>
        <div className="flex flex-wrap gap-2">
          {RULES.map((rule) => (
            <Fragment key={rule.id}>
              <button
                type="button"
                className="rule tip"
                data-tip={rule.why}
                data-tip-side="top"
                aria-pressed={rules[rule.id]}
                aria-describedby={`${id}-${rule.id}`}
                onClick={() => toggle(rule.id)}
              >
                <span className="rule-box" aria-hidden="true">
                  <Check size={12} strokeWidth={3} />
                </span>
                {rule.label}
              </button>
              <span id={`${id}-${rule.id}`} hidden>
                {rule.why}
              </span>
            </Fragment>
          ))}
        </div>
      </fieldset>

      <div ref={flow} className="refinery-flow">
        <section className="layer" data-tone="bronze" aria-label="Bronze, raw rows">
          <header>
            <Heading>Bronze</Heading>
            <p>{bronzeOrders.length} rows, as they arrived</p>
          </header>
          <table>
            <thead>
              <tr>
                <th scope="col">id</th>
                <th scope="col">date</th>
                <th scope="col">city</th>
                <th scope="col" className="num">
                  amount
                </th>
              </tr>
            </thead>
            <tbody>
              {bronzeOrders.map((row, index) => (
                <tr key={index}>
                  <td>{row.id}</td>
                  <td>{row.date}</td>
                  <td>{showSpaces(row.city)}</td>
                  <td className="num">{row.amount || <span className="text-fg-3">empty</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="layer" data-tone="silver" aria-label="Silver, cleaned rows">
          <header>
            <Heading>Silver</Heading>
            <p>
              {kept} kept, {silver.length - kept} set aside
            </p>
          </header>
          <table>
            <thead>
              <tr>
                <th scope="col">id</th>
                <th scope="col">date</th>
                <th scope="col">city</th>
                <th scope="col" className="num">
                  amount
                </th>
              </tr>
            </thead>
            <tbody>
              {silver.map((row) => (
                <tr key={row.row} data-rejected={row.rejected ? "" : undefined}>
                  <td>{row.id}</td>
                  {row.rejected ? (
                    <td colSpan={3} className="reason">
                      <span>
                        <X size={12} aria-hidden="true" /> {row.rejected}
                      </span>
                    </td>
                  ) : (
                    <>
                      <td className={cn(row.changed.includes("date") && "mended")}>{row.date}</td>
                      <td className={cn(row.changed.includes("city") && "mended")}>{showSpaces(row.city)}</td>
                      <td className="num">{rupees.format(row.value)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="layer" data-tone="gold" data-dark={off.length ? "" : undefined} aria-label="Gold, revenue by city">
          <header>
            <Heading>Gold</Heading>
            <p>Revenue by city</p>
          </header>
          <div aria-live="polite">
            <ul>
              {gold.map((row) => (
                <li key={row.city}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span>{showSpaces(row.city)}</span>
                    <span>₹{rupees.format(row.revenue)}</span>
                  </span>
                  <span
                    className="gold-bar"
                    aria-hidden="true"
                    style={{ "--share": Math.max(0, row.revenue) / best } as React.CSSProperties}
                  />
                </li>
              ))}
            </ul>
            <div className="verdict" data-ok={off.length === 0}>
              {off.length ? (
                off.map((rule) => <p key={rule.id}>{rule.without}</p>)
              ) : (
                <p>Three cities, one row each. Safe to put on a dashboard.</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
