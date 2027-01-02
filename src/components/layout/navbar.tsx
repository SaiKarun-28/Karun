"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_LINKS = [
  { href: "#hero", label: "Home", id: "hero" },
  { href: "#projects", label: "Projects", id: "projects" },
  { href: "#skills", label: "Skills", id: "skills" },
  { href: "#experience", label: "Experience", id: "experience" },
  { href: "#about", label: "About", id: "about" },
  { href: "#certificates", label: "Certifications", id: "certificates" },
  { href: "#resume", label: "Resume", id: "resume" },
  { href: "#contact", label: "Contact", id: "contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string | null>("hero");
  const isHome = pathname === "/" || pathname === "";

  React.useEffect(() => {
    if (!isHome) {
      return;
    }

    const sectionIds = ["hero", "featured-projects", ...NAV_LINKS.filter((l) => l.id !== "hero").map((link) => link.id)];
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
          if (topId === "featured-projects") {
            setActiveId("projects");
          } else {
            setActiveId(navIdSet.has(topId) ? topId : null);
          }
        }
      },
      {
        rootMargin: "-18% 0px -55% 0px",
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
      router.push(id === "hero" ? "/" : `/#${id}`);
      return;
    }
    if (id === "hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setActiveId("hero");
      window.history.replaceState(null, "", "/");
      return;
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
    window.history.replaceState(null, "", `/#${id}`);
  }

  // Close mobile menu on Escape
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-[55] border-b border-border bg-background/95 backdrop-blur-sm">
      <nav
        aria-label="Main navigation"
        className="section-shell relative flex h-16 items-center justify-between gap-4 sm:h-[72px]"
      >
        {/* Editorial SK monogram */}
        <Link
          href="/"
          onClick={(event) => {
            if (isHome) {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
              setActiveId("hero");
              window.history.replaceState(null, "", "/");
            }
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-sm transition-opacity hover:opacity-75 focus-visible-ring"
          aria-label="Karun — Home"
        >
          <span className="font-heading text-[26px] font-bold leading-none tracking-[-0.08em] text-foreground">
            SK
          </span>
          <span className="sr-only">Karun</span>
        </Link>

        {/* Desktop navigation links */}
        <div className="hidden items-center gap-5 lg:flex xl:gap-6">
          {NAV_LINKS.map((link) => {
            const active = isHome && activeId === link.id;
            return (
              <Link
                key={link.id}
                href={link.id === "hero" ? "/" : `/${link.href}`}
                onClick={(event) => goToSection(link.id, event)}
                aria-current={active ? "true" : undefined}
                className={`relative whitespace-nowrap py-1 text-[13.5px] transition-colors focus-visible-ring rounded-sm ${
                  active
                    ? "font-semibold text-[#C83C12]"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-[#F4511E]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Right action pill matching editorial reference */}
        <div className="flex items-center gap-3">
          <Link
            href="/#contact"
            onClick={(event) => goToSection("contact", event)}
            className="hidden sm:inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#F4511E] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#D94314] focus-visible-ring"
          >
            Let&apos;s Connect <span aria-hidden="true">&rarr;</span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:border-foreground focus-visible-ring lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav-menu"
          >
            <svg
              width="19"
              height="19"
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

        {/* Mobile dropdown navigation */}
        {open && (
          <ul
            id="mobile-nav-menu"
            className="absolute top-[calc(100%+8px)] right-0 z-[60] flex w-[240px] flex-col gap-0.5 rounded-lg border border-border bg-card p-2 shadow-[0_14px_34px_rgba(23,23,23,0.12)] lg:hidden"
          >
            {NAV_LINKS.map((link) => {
              const active = isHome && activeId === link.id;
              return (
                <li key={link.id}>
                  <Link
                    href={link.id === "hero" ? "/" : `/${link.href}`}
                    onClick={(event) => goToSection(link.id, event)}
                    aria-current={active ? "true" : undefined}
                    className={`block rounded-md px-3.5 py-2.5 text-sm transition-colors focus-visible-ring ${
                      active
                        ? "bg-secondary font-semibold text-[#C83C12]"
                        : "text-foreground/80 hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li className="mt-1 border-t border-border pt-2 sm:hidden">
              <Link
                href="/#contact"
                onClick={(event) => goToSection("contact", event)}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#F4511E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D94314] focus-visible-ring"
              >
                Let&apos;s Connect <span aria-hidden="true">&rarr;</span>
              </Link>
            </li>
          </ul>
        )}
      </nav>
    </header>
  );
}
