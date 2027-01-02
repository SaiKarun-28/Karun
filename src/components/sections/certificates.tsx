"use client";

import { useState } from "react";
import { m, AnimatePresence } from "motion/react";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import certificatesData from "@/content/certificates.json";

interface Certificate {
  id: string;
  title: string;
  issuer: string;
  issueDate?: string | null;
  credentialUrl?: string | null;
  filePath?: string | null;
  tags?: string[];
  public?: boolean;
  sourceHash?: string;
}

const INITIAL_COUNT = 3;

const springConfig = { type: "spring", stiffness: 280, damping: 28, mass: 1 } as const;
const springCard = { type: "spring", stiffness: 300, damping: 26, mass: 0.8 } as const;
const springQuick = { type: "spring", stiffness: 400, damping: 30, mass: 0.7 } as const;

function credentialHrefFor(cert: Certificate): string | null {
  return cert.credentialUrl ?? (cert.filePath ? `/certificates/${cert.filePath}` : null);
}

export function Certificates() {
  const certificates: Certificate[] = (
    (certificatesData as { certificates: Certificate[] }).certificates ?? []
  );

  const [expanded, setExpanded] = useState(false);
  const initialCertificates = certificates.slice(0, INITIAL_COUNT);
  const remainingCertificates = certificates.slice(INITIAL_COUNT);

  return (
    <section className="scroll-mt-24 border-t border-border px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="section-accent mb-4">
          <span className="section-kicker shrink-0 text-[#C83C12]">06 / Credentials</span>
          <h2 className="shrink-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground">
            Certificates
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>
        {certificates.length > 0 && (
          <p className="mb-10 max-w-2xl text-[15.5px] text-muted-foreground">
            {certificates.length} certificates from Google Cloud, HackerRank, and NPTEL.
          </p>
        )}

        {certificates.length === 0 ? (
          <div className="material-medium p-8">
            <div className="py-12 text-center">
              <p className="text-muted-foreground">
                No certificates available.
              </p>
            </div>
          </div>
        ) : (
          <>
            <m.div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {initialCertificates.map((cert, index) => (
                <m.div
                  key={cert.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...springCard, delay: index * 0.05 }}
                >
                  <CertificateCard cert={cert} />
                </m.div>
              ))}
            </m.div>

            <AnimatePresence>
              {expanded && remainingCertificates.length > 0 && (
                <m.div
                  key="more"
                  id="certificates-more"
                  role="region"
                  aria-label="All remaining certificates"
                  className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {remainingCertificates.map((cert, index) => (
                    <m.div
                      key={cert.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...springCard, delay: index * 0.05 }}
                    >
                      <CertificateCard cert={cert} />
                    </m.div>
                  ))}
                </m.div>
              )}
            </AnimatePresence>

            {remainingCertificates.length > 0 && (
              <m.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springConfig, delay: 0.15 }}
                className="mt-10 flex justify-center"
              >
                <m.button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-expanded={expanded}
                  aria-controls="certificates-more"
                  whileHover={{ y: -1, transition: springQuick }}
                  whileTap={{ scale: 0.98, transition: springQuick }}
                  className="min-h-11 rounded-full border border-foreground/30 bg-card px-7 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-secondary focus-visible-ring"
                >
                  {expanded
                    ? "Show less"
                    : `View more (${remainingCertificates.length} more)`}
                </m.button>
              </m.div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function CertificateCard({ cert }: { cert: Certificate }) {
  const credentialHref = credentialHrefFor(cert);
  const tags = cert.tags ?? [];

  return (
    <Card padded elevated material="editorial" className="rounded-lg hover-glow-teal">
      <CardHeader title={cert.title} description={cert.issuer} />
      <CardContent>
        {cert.issueDate && (
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Issued {cert.issueDate}
          </p>
        )}
        {tags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-sm border border-border bg-secondary/70 px-2.5 py-0.5 text-[11.5px] text-foreground/85"
              >
                {tag}
              </span>
            ))}
            {tags.length > 3 && (
              <span className="rounded-sm border border-border bg-secondary/70 px-2.5 py-0.5 text-[11.5px] text-muted-foreground">
                +{tags.length - 3} more
              </span>
            )}
          </div>
        )}
        {credentialHref && (
          <a
            href={credentialHref}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-link inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#C83C12] focus-visible-ring rounded-sm"
          >
            View Credential
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        )}
      </CardContent>
      <CardFooter>
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#F4511E]/35 bg-[#F4511E]/10 px-2.5 py-0.5 text-xs font-semibold text-[#C83C12]">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          Verified
        </span>
      </CardFooter>
    </Card>
  );
}
