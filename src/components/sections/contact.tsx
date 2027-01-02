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

const springConfig = { type: "spring", stiffness: 280, damping: 28, mass: 1 } as const;
const springLink = { type: "spring", stiffness: 300, damping: 26, mass: 0.8 } as const;

export function Contact() {
  const profile = profileData as unknown as ProfileData;
  const contactLinks = buildContactLinks(profile);
  const [phoneRevealed, setPhoneRevealed] = React.useState(false);

  return (
    <section className="scroll-mt-24 border-t border-border px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="section-accent mb-10">
          <span className="section-kicker shrink-0 text-[#C83C12]">08 / Get in Touch</span>
          <h2 className="shrink-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground">
            Let&apos;s connect
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <m.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig, delay: 0.05 }}
          className="grid items-start gap-10 md:grid-cols-[1fr_1.15fr] md:gap-16"
        >
          <div className="space-y-5">
            <p className="font-heading text-xl leading-[1.5] text-foreground sm:text-2xl">
              I&apos;m looking for entry-level opportunities in data analytics
              and AI automation. The fastest way to reach me is email &mdash; or find
              my work and profile on GitHub and LinkedIn.
            </p>
            <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-[#F4511E]" aria-hidden="true" />
              Based in the Greater Hyderabad Area.
            </p>
          </div>

          {contactLinks.length > 0 && (
            <m.ul
              className="divide-y divide-border border-y border-border"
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
                      hidden: { opacity: 0, x: -12 },
                      visible: { opacity: 1, x: 0, transition: springLink },
                    }}
                  >
                    <a
                      href={link.label === "Phone" ? "#" : link.href}
                      aria-label={link.ariaLabel}
                      onClick={
                        link.label === "Phone"
                          ? (e) => {
                              e.preventDefault();
                              setPhoneRevealed((v) => !v);
                            }
                          : undefined
                      }
                      {...(isExternal && link.label !== "Phone"
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="group flex min-h-[68px] items-center gap-4 px-2 py-4 transition-colors hover:bg-secondary/60 focus-visible-ring"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card font-mono text-xs font-medium text-foreground transition-colors group-hover:border-[#F4511E] group-hover:text-[#C83C12]"
                        aria-hidden="true"
                      >
                        {link.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-lg font-bold text-foreground">
                          {link.label}
                          {isExternal && (
                            <span className="sr-only"> (opens in a new tab)</span>
                          )}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {link.label === "Phone" && phoneRevealed ? (
                            <span className="select-all font-mono text-foreground">
                              {profile.contact?.mobile ?? link.hint}
                            </span>
                          ) : (
                            link.hint
                          )}
                        </span>
                      </span>
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground transition-all group-hover:border-[#F4511E] group-hover:bg-[#F4511E] group-hover:text-white"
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
