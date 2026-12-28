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
    <header className="sticky top-0 z-[55] px-4 pt-3 pb-2 sm:px-6">
      <nav
        aria-label="Main navigation"
        className="relative mx-auto flex max-w-[82rem] items-center justify-between gap-4 rounded-2xl border border-border/80 bg-[#0A0C12]/75 px-4 py-2.5 shadow-2xl backdrop-blur-xl sm:px-5 sm:py-2.5"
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
          className="inline-flex items-center gap-2.5 rounded-lg pr-2 text-foreground transition-opacity hover:opacity-90 focus-visible-ring"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/10 font-mono text-xs font-semibold text-primary">
            K.
          </span>
          <span className="text-sm font-semibold tracking-tight">Karun</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isHome && activeId === link.id;
            return (
              <Link
                key={link.id}
                href={`/${link.href}`}
                onClick={(event) => goToSection(link.id, event)}
                aria-current={active ? "true" : undefined}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible-ring ${
                  active
                    ? "bg-primary/12 text-primary border border-primary/25"
                    : "border border-transparent text-muted-foreground hover:bg-[#131720]/80 hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openAssistant}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-[#0E1118]/80 px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/45 hover:text-primary focus-visible-ring"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="text-primary"
            >
              <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
            </svg>
            Ask AI
          </button>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg border border-border p-2 text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible-ring lg:hidden"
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
            className="absolute top-[calc(100%+10px)] right-0 z-[60] flex w-[250px] flex-col gap-1 rounded-2xl border border-border bg-[#0A0C12]/95 p-3 shadow-2xl backdrop-blur-xl lg:hidden"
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
                  className={`rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-primary/12 text-primary font-medium"
                      : "text-muted-foreground hover:bg-[#131720] hover:text-foreground"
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
              className="mt-1 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2.5 text-left text-sm font-medium text-primary transition-colors hover:bg-primary/15 sm:hidden"
            >
              Ask AI Assistant
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
