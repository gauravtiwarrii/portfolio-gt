import Link from "next/link";
import { type Inline, parseBlocks } from "@/lib/assistant/rich-text";

function Inlines({ parts, onNavigate }: { parts: readonly Inline[]; onNavigate: () => void }) {
  return parts.map((part, index) => {
    if (part.kind === "bold") return <strong key={index}>{part.text}</strong>;
    if (part.kind !== "link") return <span key={index}>{part.text}</span>;
    if (part.href.startsWith("/") && !part.href.endsWith(".pdf")) {
      return (
        <Link key={index} href={part.href} onClick={onNavigate}>
          {part.text}
        </Link>
      );
    }
    return (
      <a key={index} href={part.href}>
        {part.text}
      </a>
    );
  });
}

export function RichText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  return (
    <div className="prose chat-text">
      {parseBlocks(text).map((block, index) =>
        block.kind === "list" ? (
          <ul key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <Inlines parts={item} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            <Inlines parts={block.content} onNavigate={onNavigate} />
          </p>
        ),
      )}
    </div>
  );
}
