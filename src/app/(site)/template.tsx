import { ViewTransition } from "react";

/** A template remounts when the page below it changes, which is what fires enter and exit. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="page-ground">{children}</div>
    </ViewTransition>
  );
}
