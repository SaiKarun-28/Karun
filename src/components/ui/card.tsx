"use client";

import { m } from "motion/react";
import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  elevated?: boolean;
  material?: "heavy" | "medium" | "light" | "editorial";
}

const materialClasses: Record<string, string> = {
  heavy: "material-heavy",
  medium: "material-medium",
  light: "material-light",
  editorial: "material-medium",
};

const springConfig = { type: "spring" as const, stiffness: 300, damping: 26, mass: 0.8 };
const springQuick = { type: "spring" as const, stiffness: 400, damping: 30, mass: 0.7 };

export function Card({
  className = "",
  padded = false,
  elevated = false,
  material = "medium",
  children,
  ...props
}: CardProps) {
  const matClass = materialClasses[material] || materialClasses.medium;

  const springHover = { y: -3, transition: springConfig };
  const springTap = { scale: 0.995, transition: springQuick };

  return (
    <m.div
      className={`relative flex h-full flex-col rounded-lg border border-border overflow-hidden motion-safe ${padded ? "p-6" : "p-4"} ${matClass} ${className}`}
      whileHover={elevated ? springHover : { y: -1, transition: springConfig }}
      whileTap={springTap}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </m.div>
  );
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
}

export function CardHeader({
  className = "",
  title,
  description,
  children,
}: CardHeaderProps) {
  return (
    <div className={`grid grid-cols-1 gap-1.5 ${className}`}>
      {title && (
        <h3 className="text-xl font-bold tracking-[-0.02em] font-heading text-foreground">
          {title}
        </h3>
      )}
      {description && (
        <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground font-sans">
          {description}
        </p>
      )}
      {children}
    </div>
  );
}

export function CardContent({
  className = "",
  children,
}: HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
  return (
    <div className={`mt-3 flex flex-1 flex-col gap-3 ${className}`}>{children}</div>
  );
}

export function CardFooter({
  className = "",
  children,
}: HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
  return (
    <div
      className={`mt-auto flex flex-row items-center justify-between gap-2 border-t border-border pt-4 ${className}`}
    >
      {children}
    </div>
  );
}