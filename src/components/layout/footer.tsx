"use client";

import { m } from "motion/react";
import profileData from "@/content/profile.json";

interface ProfileData {
  contact?: { email?: string | null; mobile?: string | null; linkedIn?: string | null };
  github?: { url?: string | null } | null;
}

const springConfig = { type: "spring" as const, stiffness: 280, damping: 26, mass: 1 };
const springQuick = { type: "spring" as const, stiffness: 400, damping: 30, mass: 0.7 };

export function Footer() {
  const profile = profileData as unknown as ProfileData;
  const githubUrl = profile.github?.url;
  const email = profile.contact?.email;
  const mobile = profile.contact?.mobile;
  const linkedIn = profile.contact?.linkedIn;

  return (
    <footer className="border-t border-border/40 mt-auto">
      <m.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springConfig}
        className="py-10"
      >
        <div className="section-shell">
          <m.div
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-sm"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig, delay: 0.1 }}
          >
            <nav className="flex flex-wrap items-center justify-center gap-4 md:gap-6 flex-1">
              {githubUrl && (
                <m.a
                  key="github"
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors rounded-sm focus-visible-ring"
                  whileHover={{ scale: 1.02, transition: springQuick }}
                  whileTap={{ scale: 0.98, transition: springQuick }}
                >
                  GitHub
                </m.a>
              )}
              {linkedIn && (
                <m.a
                  key="linkedin"
                  href={linkedIn}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors rounded-sm focus-visible-ring"
                  whileHover={{ scale: 1.02, transition: springQuick }}
                  whileTap={{ scale: 0.98, transition: springQuick }}
                >
                  LinkedIn
                </m.a>
              )}
              {email && (
                <m.a
                  key="email"
                  href={`mailto:${email}`}
                  className="text-muted-foreground hover:text-primary transition-colors rounded-sm focus-visible-ring"
                  whileHover={{ scale: 1.02, transition: springQuick }}
                  whileTap={{ scale: 0.98, transition: springQuick }}
                >
                  Email
                </m.a>
              )}
              {mobile && (
                <m.a
                  key="phone"
                  href={`tel:${mobile.replace(/\s+/g, "")}`}
                  className="text-muted-foreground hover:text-primary transition-colors rounded-sm focus-visible-ring"
                  whileHover={{ scale: 1.02, transition: springQuick }}
                  whileTap={{ scale: 0.98, transition: springQuick }}
                >
                  Phone
                </m.a>
              )}
            </nav>

            <div className="flex items-center justify-center gap-4 md:pr-16">
              <p className="text-xs text-muted-foreground">
                &copy; 2026 Karun.
              </p>
            </div>
          </m.div>
        </div>
      </m.div>
    </footer>
  );
}
