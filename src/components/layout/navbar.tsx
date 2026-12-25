"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_LINKS = [
  { href: "#about", label: "About", id: "about" },
  { href: "#projects", label: "Projects", id: "projects" },
  { href: "#skills", label: "Skills", id: "skills" },
  { href: "#certificates", label: "Certifications", id: "certificates" },
  { href: "#resume", label: "Resume", id: "resume" },
  { href: "#contact", label: "Contact", id: "contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const isHome = pathname === "/" || pathname === "";
  const activeHash = pathname.split("#")[1] || (isHome ? null : null);

  function goToSection(id: string, event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) {
    event.preventDefault();
    setOpen(false);
    if (!isHome) {
      router.push(`/#${id}`);
      return;
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `/#${id}`);
  }

  return (
    <header className="sticky top-0 z-[55] px-4 pt-3 sm:px-6 pb-2">
      <nav
        aria-label="Main navigation"
        className="relative mx-auto flex max-w-[82rem] items-center justify-between rounded-[1rem] border border-border bg-[#0A0C12]/75 px-4 py-2.5 shadow-2xl backdrop-blur-xl sm:px-6 sm:py-3"
      >
        <div className="flex gap-4 lg:gap-6">
          {NAV_LINKS.map((link) => {
            const active = activeHash === link.id;
            return (
              <Link
                key={link.id}
                href={`/${link.href}`}
                onClick={(event) => goToSection(link.id, event)}
                className="text-sm font-medium transition-colors whitespace-nowrap px-3 py-1.5 rounded-md"
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="rounded-lg border border-border p-2 text-foreground lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            {open ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
        {open && (
          <div
            className="absolute z-[60] top-[calc(100%+10px)] left-1/2 -translate-x-1/2 flex w-[260px] flex-col gap-1 rounded-xl border border-border bg-[#0A0C12]/90 p-3 shadow-2xl backdrop-blur-xl lg:hidden"
            role="menu"
          >
            {NAV_LINKS.map((link) => {
              const active = activeHash === link.id;
              return (
                <Link
                  key={link.id}
                  href={`/${link.href}`}
                  onClick={(event) => goToSection(link.id, event)}
                  role="menuitem"
                  aria-current={active ? "page" : undefined}
                  className="rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-[#131720] hover:text-foreground"
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    </header>
  );
}
