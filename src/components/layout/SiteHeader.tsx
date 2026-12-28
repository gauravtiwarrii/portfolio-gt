import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { profile } from "@/data/profile";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";
import { PaletteButton } from "./PaletteButton";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="site-header no-print">
      <div className="shell nav-bar">
        <Link href="/" className="nav-brand" aria-label={`${profile.name}, home`}>
          <Logo className="size-6" />
          <span>{profile.name}</span>
        </Link>
        <NavLinks />
        <Link href="/#contact" className="btn btn-solid btn-sm mr-1 max-xs:hidden lg:hidden">
          Contact
        </Link>
        <PaletteButton />
        <ThemeToggle className="hidden sm:grid" />
        <MobileMenu />
      </div>
    </header>
  );
}
