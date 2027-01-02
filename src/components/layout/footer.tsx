"use client";

import profileData from "@/content/profile.json";

interface ProfileData {
  contact?: { email?: string | null; mobile?: string | null; linkedIn?: string | null };
  github?: { url?: string | null } | null;
}

export function Footer() {
  const profile = profileData as unknown as ProfileData;
  const githubUrl = profile.github?.url;
  const email = profile.contact?.email;
  const mobile = profile.contact?.mobile;
  const linkedIn = profile.contact?.linkedIn;

  return (
    <footer className="mt-auto border-t border-border bg-secondary/45">
      <div className="section-shell py-10 sm:py-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <span className="font-heading text-xl font-bold tracking-[-0.06em] text-foreground">
              SK
            </span>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">
              Data Science &amp; AI Automation &middot; Greater Hyderabad Area
            </p>
          </div>

          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
          >
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-link text-muted-foreground transition-colors hover:text-foreground focus-visible-ring rounded-sm"
              >
                GitHub
              </a>
            )}
            {linkedIn && (
              <a
                href={linkedIn}
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-link text-muted-foreground transition-colors hover:text-foreground focus-visible-ring rounded-sm"
              >
                LinkedIn
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="editorial-link text-muted-foreground transition-colors hover:text-foreground focus-visible-ring rounded-sm"
              >
                Email
              </a>
            )}
            {mobile && (
              <a
                href={`tel:${mobile.replace(/\s+/g, "")}`}
                className="editorial-link text-muted-foreground transition-colors hover:text-foreground focus-visible-ring rounded-sm"
              >
                Phone
              </a>
            )}
          </nav>

          <p className="text-xs text-muted-foreground md:pr-14">
            &copy; 2026 Karun.
          </p>
        </div>
      </div>
    </footer>
  );
}
