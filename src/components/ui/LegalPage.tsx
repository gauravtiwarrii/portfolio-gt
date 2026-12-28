import Link from "next/link";
import { legalNav } from "@/data/navigation";
import { LEGAL_UPDATED, type LegalDoc } from "@/content/legal";
import { formatLongDay } from "@/lib/format";
import { renderPost } from "@/lib/mdx";

export async function LegalPage({ doc, path, children }: { doc: LegalDoc; path: string; children?: React.ReactNode }) {
  const { content } = await renderPost({ body: doc.body, format: "md" });
  return (
    <div className="page-top pb-[var(--section)]">
      <div className="shell">
        <h1 className="text-title sm:text-display">{doc.title}</h1>
        <p className="mt-4 text-fg-3">
          Last updated <time dateTime={LEGAL_UPDATED}>{formatLongDay(LEGAL_UPDATED)}</time>
        </p>
        <div className="prose mt-12 max-w-[43rem]">{content}</div>
        {children}
        <nav aria-label="Other policies" className="mt-16 flex flex-wrap gap-x-7 gap-y-2 border-t border-line pt-6">
          {legalNav
            .filter((item) => item.href !== path)
            .map((item) => (
              <Link key={item.href} href={item.href} className="link text-fg-2">
                {item.label}
              </Link>
            ))}
        </nav>
      </div>
    </div>
  );
}
