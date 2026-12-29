import { ArrowUpRight } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Lines } from "@/components/motion/Lines";
import { CopyButton } from "@/components/ui/CopyButton";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { LocalTime } from "@/components/ui/LocalTime";
import { LakeView } from "@/components/world/LakeView";
import { profile } from "@/data/profile";
import { contactConfigured } from "@/lib/env";

const title = "Let's build something meaningful.";

/** The far shore. The house from the opening view is still there, with its lights on. */
export function Contact({ as: Tag = "h2" }: { as?: "h1" | "h2" }) {
  const { location, availability } = profile;
  return (
    <section id="contact" className="contact" aria-label="Contact">
      <div className="shell contact-body">
        <div className="contact-words">
          <Tag className="text-display">{Tag === "h2" ? <Lines>{title}</Lines> : title}</Tag>
          <p className="mt-5 max-w-[29rem] text-lead">
            Have an opportunity, a product idea, or an interesting engineering problem? I&apos;d love to hear from you.
          </p>
          <p className="contact-detail mt-4 max-w-[29rem] text-[0.9375rem]">
            {availability.open ? `${availability.detail} ` : ""}
            <span className="block">
              {location.currentShort}, <LocalTime timeZone={location.timeZone} label={location.timeZoneLabel} />
            </span>
          </p>
        </div>

        <div className="contact-links">
          <a href={`mailto:${profile.email}`} className="link text-lead font-medium break-all">
            {profile.email}
          </a>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <CopyButton value={profile.email} label="Copy email address" className="btn btn-line">
              Copy Email
            </CopyButton>
            <a href={profile.links.linkedin} className="btn btn-line">
              <LinkedInIcon width={15} height={15} /> LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <a href={profile.links.github} className="btn btn-line">
              <GitHubIcon width={16} height={16} /> GitHub <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="contact-form">
          <ContactForm email={profile.email} configured={contactConfigured()} />
        </div>
      </div>
      <LakeView view="far" label="The same glass house seen from across the lake, small under a wide sky." />
    </section>
  );
}
