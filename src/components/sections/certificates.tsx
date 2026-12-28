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

const springConfig = { type: "spring", stiffness: 280, damping: 26, mass: 1 } as const;
const springCard = { type: "spring", stiffness: 300, damping: 25, mass: 0.8 } as const;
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
    <section className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell">
        <div className="section-accent mb-10">
          <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
            Certificates
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>
        {certificates.length > 0 && (
          <p className="text-muted-foreground mb-2">
            {certificates.length} certificates from Google Cloud, HackerRank, and NPTEL.
          </p>
        )}

        {certificates.length === 0 ? (
          <div className="material-medium p-8">
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                No certificates available.
              </p>
            </div>
          </div>
        ) : (
          <>
            <m.div
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {initialCertificates.map((cert, index) => (
                <m.div key={cert.id} initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...springCard, delay: index * 0.05 }}>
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
                  className="mt-6 grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {remainingCertificates.map((cert, index) => (
                    <m.div key={cert.id} initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...springCard, delay: index * 0.05 }}>
                      <CertificateCard cert={cert} />
                    </m.div>
                  ))}
                </m.div>
              )}
            </AnimatePresence>

            {remainingCertificates.length > 0 && (
              <m.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springConfig, delay: 0.2 }}
                className="mt-8 flex justify-center"
              >
                <m.button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-expanded={expanded}
                  aria-controls="certificates-more"
                  whileHover={{ scale: 1.02, transition: springQuick }}
                  whileTap={{ scale: 0.98, transition: springQuick }}
                  className="min-h-11 rounded-full border border-border bg-card px-6 py-2.5 text-sm font-medium text-foreground transition-all hover:border-primary/50 hover:text-primary focus-visible-ring"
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
    <Card padded elevated material="medium" className="rounded-2xl hover-glow-teal">
      <CardHeader title={cert.title} description={cert.issuer} />
      <CardContent>
        {cert.issueDate && (
          <p className="text-xs text-muted-foreground mb-3">Issued {cert.issueDate}</p>
        )}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-border/60 bg-[#0A0C12]/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                {tag}
              </span>
            ))}
            {tags.length > 3 && (
              <span className="rounded-md border border-border/60 bg-[#0A0C12]/50 px-2.5 py-1 text-xs text-muted-foreground">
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
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View Credential
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        )}
      </CardContent>
      <CardFooter>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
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
