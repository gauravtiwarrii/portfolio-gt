export interface NavItem {
  id: string;
  label: string;
  href: string;
  /** Route prefixes that count as being "inside" this item. */
  owns?: readonly string[];
}

export const mainNav: readonly NavItem[] = [
  { id: "top", label: "Home", href: "/" },
  { id: "about", label: "About", href: "/#about", owns: ["/about"] },
  { id: "work", label: "Work", href: "/#work", owns: ["/projects"] },
  { id: "experience", label: "Experience", href: "/#experience" },
  { id: "skills", label: "Skills", href: "/#skills" },
  { id: "writing", label: "Writing", href: "/#writing", owns: ["/blog"] },
  { id: "contact", label: "Contact", href: "/#contact", owns: ["/contact"] },
];

export const legalNav = [
  { label: "Privacy", href: "/privacy-policy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookie-policy" },
  { label: "Disclaimer", href: "/disclaimer" },
] as const;
