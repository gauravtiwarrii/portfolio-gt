import Link from "next/link";
import { SignName } from "@/components/motion/SignName";
import { Logo } from "@/components/ui/Logo";
import { legalNav } from "@/data/navigation";
import { profile } from "@/data/profile";
import { adsServed } from "@/lib/adsense";
import { CookieChoices } from "./CookieChoices";
import { FooterPreferences } from "./FooterPreferences";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "All projects", href: "/projects" },
      { label: "Writing", href: "/blog" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Other views",
    links: [
      { label: "60-second summary", href: "/hire" },
      { label: "Engineer Mode", href: "/engineer" },
    ],
  },
  {
    title: "Elsewhere",
    links: [
      { label: "GitHub", href: profile.links.github },
      { label: "LinkedIn", href: profile.links.linkedin },
      { label: "Email", href: `mailto:${profile.email}` },
      { label: "RSS", href: "/rss.xml" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="shell footer-body">
        <div>
          <Link href="/" className="nav-brand" aria-label={`${profile.name}, home`}>
            <Logo className="size-7" />
            <span>{profile.name}</span>
          </Link>
          <p className="mt-3 max-w-[30ch] text-fg-2">
            {profile.role}, based in {profile.location.currentShort}.
          </p>
          <div className="mt-6">
            <FooterPreferences />
          </div>
        </div>
        <div className="footer-links">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} prefetch={link.href.startsWith("/rss") ? false : undefined}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="shell">
        <SignName>{profile.name}</SignName>
        {/* Kept to the left, and clear of the bottom on phones: the assistant button lives in that corner. */}
        <div className="footer-legal">
          <p>
            © {new Date().getFullYear()} {profile.name}
          </p>
          <ul>
            {legalNav.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
            {adsServed() ? (
              <li>
                <CookieChoices />
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </footer>
  );
}
