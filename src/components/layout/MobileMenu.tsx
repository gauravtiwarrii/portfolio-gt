"use client";

import { ArrowDownToLine, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { mainNav } from "@/data/navigation";
import { profile, resumeFileName, resumes } from "@/data/profile";
import { useActiveNav } from "@/hooks/use-active-nav";
import { toggleMotion, useMotionPreference } from "@/hooks/use-preferences";
import { ThemeToggle } from "./ThemeToggle";

export function MobileMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useActiveNav();
  const motion = useMotionPreference();
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className="icon-btn lg:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <svg viewBox="0 0 20 20" width="20" height="20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M3 7h14M3 13h14" />
        </svg>
      </button>

      <dialog ref={dialog} data-modal className="mobile-menu" aria-label="Menu">
        <div className="sheet flex min-h-full flex-col">
          <div className="flex items-center justify-between">
            <Link href="/" onClick={close} className="nav-brand" aria-label={`${profile.name}, home`}>
              <Logo className="size-6" />
              <span>{profile.name}</span>
            </Link>
            <button type="button" className="icon-btn" aria-label="Close menu" onClick={close}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Main" className="my-auto py-8">
            <ul>
              {mainNav.map((item, index) => (
                <li key={item.id} className="mobile-menu-item" style={{ "--i": index } as React.CSSProperties}>
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active === item.id ? "location" : undefined}
                    className="mobile-menu-link"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid gap-5 border-t border-line pt-5">
            <a href={resumes[0].href} download={resumeFileName(resumes[0])} className="btn btn-line w-full" onClick={close}>
              <ArrowDownToLine size={17} aria-hidden="true" />
              Download Resume
            </a>
            <div className="flex items-center justify-between">
              <div className="-ml-2.5 flex">
                <a href={profile.links.github} className="icon-btn" aria-label="GitHub">
                  <GitHubIcon />
                </a>
                <a href={profile.links.linkedin} className="icon-btn" aria-label="LinkedIn">
                  <LinkedInIcon />
                </a>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" className="btn btn-quiet btn-sm" onClick={toggleMotion}>
                  {motion === "full" ? "Reduce motion" : "Allow motion"}
                </button>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
