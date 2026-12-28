import { AssistantLauncher } from "@/components/layout/AssistantLauncher";
import { Overlays } from "@/components/layout/Overlays";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Doorway } from "@/components/motion/Doorway";
import { Handles } from "@/components/motion/Handles";
import { Swatches } from "@/components/motion/Swatches";
import { ConsentBanner } from "@/components/privacy/ConsentBanner";
import { adsServed } from "@/lib/adsense";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="read-progress" aria-hidden="true" />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
      <AssistantLauncher />
      <Overlays />
      <Doorway />
      <Handles />
      <Swatches />
      {adsServed() ? <ConsentBanner /> : null}
    </>
  );
}
