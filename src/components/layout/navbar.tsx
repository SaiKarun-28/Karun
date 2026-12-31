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
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const isHome = pathname === "/" || pathname === "";

  React.useEffect(() => {
    if (!isHome) {
      return;
    }

    const sectionIds = ["hero", "featured-projects", ...NAV_LINKS.map((link) => link.id)];
    const navIdSet = new Set(NAV_LINKS.map((link) => link.id));
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const topId = visible[0]?.target.id;
        if (topId) {
          setActiveId(navIdSet.has(topId) ? topId : null);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHome]);

  function goToSection(id: string, event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) {
    event.preventDefault();
    setOpen(false);
    if (!isHome) {
      router.push(`/#${id}`);
      return;
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
    window.history.replaceState(null, "", `/#${id}`);
  }

  function openAssistant() {
    setOpen(false);
    window.dispatchEvent(new Event("karun:open-chat"));
  }

  return (
    <header className="sticky top-0 z-[55] border-b border-black/[0.06] bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
      <nav
        aria-label="Main navigation"
        className="section-shell relative flex h-14 items-center justify-between gap-4"
      >
        <Link
          href="/"
          onClick={(event) => {
            if (isHome) {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
              setActiveId(null);
              window.history.replaceState(null, "", "/");
            }
          }}
          className="inline-flex items-center gap-2 rounded-md text-[15px] font-semibold tracking-[-0.02em] text-foreground transition-opacity hover:opacity-75 focus-visible-ring"
        >
          Karun
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isHome && activeId === link.id;
            return (
              <Link
                key={link.id}
                href={`/${link.href}`}
                onClick={(event) => goToSection(link.id, event)}
                aria-current={active ? "true" : undefined}
                className={`whitespace-nowrap text-[13px] transition-colors focus-visible-ring rounded-sm ${
                  active
                    ? "font-semibold text-foreground"
                    : "font-normal text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openAssistant}
            className="hidden sm:inline-flex items-center gap-1 rounded-full text-[13px] font-medium text-primary transition-opacity hover:opacity-80 focus-visible-ring"
          >
            Ask AI <span aria-hidden="true">→</span>
          </button>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg p-2 text-foreground transition-colors hover:bg-black/[0.04] focus-visible-ring lg:hidden"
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
        </div>

        {open && (
          <div
            className="absolute top-[calc(100%+8px)] right-0 z-[60] flex w-[230px] flex-col gap-0.5 rounded-2xl border border-black/[0.08] bg-white/95 p-2 shadow-[0_12px_32px_rgba(0,0,0,0.1)] backdrop-blur-xl lg:hidden"
            role="menu"
          >
            {NAV_LINKS.map((link) => {
              const active = isHome && activeId === link.id;
              return (
                <Link
                  key={link.id}
                  href={`/${link.href}`}
                  onClick={(event) => goToSection(link.id, event)}
                  role="menuitem"
                  aria-current={active ? "true" : undefined}
                  className={`rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-black/[0.05] font-medium text-foreground"
                      : "text-muted-foreground hover:bg-black/[0.04] hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <button
              type="button"
              role="menuitem"
              onClick={openAssistant}
              className="mt-1 rounded-xl bg-primary/10 px-3.5 py-2.5 text-left text-sm font-medium text-primary transition-colors hover:bg-primary/15 sm:hidden"
            >
              Ask AI Assistant →
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
