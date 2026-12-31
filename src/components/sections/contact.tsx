"use client";

import { m } from "motion/react";
import React from "react";
import profileData from "@/content/profile.json";

interface ProfileData {
  contact: { email?: string | null; mobile?: string | null; linkedIn?: string | null };
  github?: { url?: string | null } | null;
  linkedin?: string | null;
}

interface ContactLink {
  label: string;
  hint: string;
  ariaLabel: string;
  href: string;
  icon: string;
}

function buildContactLinks(profile: ProfileData): ContactLink[] {
  const links: ContactLink[] = [];
  if (profile.contact?.email) {
    links.push({
      label: "Email",
      hint: "Send a message",
      ariaLabel: "Email Karun",
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.contact.email)}`,
      icon: "✉",
    });
  }
  if (profile.contact?.mobile) {
    links.push({
      label: "Phone",
      hint: "Call me",
      ariaLabel: "Call Karun",
      href: `tel:${profile.contact.mobile.replace(/\s+/g, "")}`,
      icon: "☎",
    });
  }
  if (profile.github?.url) {
    links.push({
      label: "GitHub",
      hint: "See my repositories",
      ariaLabel: "Karun's GitHub profile",
      href: profile.github.url,
      icon: "</>",
    });
  }
  const linkedInUrl = profile.contact?.linkedIn ?? profile.linkedin;
  if (linkedInUrl) {
    links.push({
      label: "LinkedIn",
      hint: "Connect professionally",
      ariaLabel: "Karun's LinkedIn profile",
      href: linkedInUrl,
      icon: "in",
    });
  }
  return links;
}

const springConfig = { type: "spring", stiffness: 280, damping: 26, mass: 1 } as const;
const springLink = { type: "spring", stiffness: 300, damping: 25, mass: 0.8 } as const;

export function Contact() {
  const profile = profileData as unknown as ProfileData;
  const contactLinks = buildContactLinks(profile);
  const [phoneRevealed, setPhoneRevealed] = React.useState(false);

  return (
    <section className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell max-w-5xl">
        <div className="section-accent mb-10">
          <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
            Let&apos;s connect
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <m.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig, delay: 0.1 }}
          className="grid items-start gap-10 md:grid-cols-[1fr_1.1fr] md:gap-14"
        >
          <div className="space-y-4">
            <m.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springLink, delay: 0.05 }}
              className="text-lg leading-relaxed text-muted-foreground"
            >
              I&apos;m looking for entry-level opportunities in data analytics
              and AI automation. The fastest way to reach me is email &mdash; or find
              my work and profile on GitHub and LinkedIn.
            </m.p>
            <m.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springLink, delay: 0.1 }}
              className="text-sm text-muted-foreground"
            >
              Based in the Greater Hyderabad Area.
            </m.p>
          </div>

          {contactLinks.length > 0 && (
            <m.ul
              className="divide-y divide-black/[0.06] border border-black/[0.07] bg-white rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.035)]"
              variants={{
                hidden: { opacity: 0 },
                visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
              }}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
            >
              {contactLinks.map((link) => {
                const isExternal = /^https?:\/\//.test(link.href);
                return (
                  <m.li
                    key={link.label}
                    variants={{
                      hidden: { opacity: 0, x: -20 },
                      visible: { opacity: 1, x: 0, transition: springLink },
                    }}
                  >
<a
  href={link.label === "Phone" ? "#" : link.href}
  aria-label={link.ariaLabel}
  onClick={link.label === "Phone" ? (e) => { e.preventDefault(); setPhoneRevealed((v) => !v); } : undefined}
  {...(isExternal && link.label !== "Phone"
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {})}
  className="group flex min-h-[56px] items-center gap-4 px-5 py-4 transition-colors hover:bg-[#F5F5F7]/80 focus-visible-ring"
>
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F5F7] font-mono text-xs text-foreground"
                        aria-hidden="true"
                      >
                        {link.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-foreground">
                          {link.label}
                          {isExternal && (
                            <span className="sr-only"> (opens in a new tab)</span>
                          )}
                        </span>
<span className="block text-sm text-muted-foreground">
  {link.label === "Phone" && phoneRevealed ? (
    <span className="select-all font-mono text-foreground">{profile.contact?.mobile ?? link.hint}</span>
  ) : (
    link.hint
  )}
</span>
                      </span>
                      <span
                        className="shrink-0 text-primary/80 transition-transform group-hover:translate-x-1 group-hover:text-primary"
                        aria-hidden="true"
                      >
                        &rarr;
                      </span>
                    </a>
                  </m.li>
                );
              })}
            </m.ul>
          )}
        </m.div>
      </div>
    </section>
  );
}
