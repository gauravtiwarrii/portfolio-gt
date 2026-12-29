import { CopyButton } from "@/components/ui/CopyButton";
import { LinkedInIcon } from "@/components/ui/icons";

/** Plain links. No share widgets, no trackers. */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const encoded = encodeURIComponent(url);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-small text-fg-3">Share</span>
      <CopyButton value={url} label="Copy link to this article" className="btn btn-line btn-sm">
        Copy link
      </CopyButton>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`} className="btn btn-line btn-sm">
        <LinkedInIcon width={14} height={14} /> LinkedIn
      </a>
      <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encoded}`} className="btn btn-line btn-sm">
        Email
      </a>
    </div>
  );
}
