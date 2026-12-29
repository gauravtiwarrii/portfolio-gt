import { isAllowedLink } from "./knowledge";

/**
 * A deliberately tiny Markdown subset: paragraphs, bullets, bold and links.
 * Output is data, never HTML, and a link survives only if it is allow-listed.
 */
export type Inline = { kind: "text" | "bold"; text: string } | { kind: "link"; text: string; href: string };
export type Block = { kind: "paragraph"; content: Inline[] } | { kind: "list"; items: Inline[][] };

const TOKEN = /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > last) parts.push({ kind: "text", text: text.slice(last, match.index) });
    const [whole, bold, label, href] = match;
    if (bold) parts.push({ kind: "bold", text: bold });
    else if (label && href && isAllowedLink(href)) parts.push({ kind: "link", text: label, href });
    else if (label) parts.push({ kind: "text", text: label });
    last = match.index + whole.length;
  }
  if (last < text.length) parts.push({ kind: "text", text: text.slice(last) });
  return parts;
}

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed) ?? /^\d+[.)]\s+(.*)$/.exec(trimmed);
    const previous = blocks.at(-1);
    if (bullet) {
      const item = parseInline(bullet[1] ?? "");
      if (previous?.kind === "list") previous.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else {
      blocks.push({ kind: "paragraph", content: parseInline(trimmed.replace(/^#+\s*/, "")) });
    }
  }
  return blocks;
}
