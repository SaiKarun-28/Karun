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
  editorial: "material-editorial",
};

// Spring configs
const springConfig = { type: "spring" as const, stiffness: 300, damping: 25, mass: 0.8 };
const springQuick = { type: "spring" as const, stiffness: 400, damping: 30, mass: 0.7 };

export function Card({
  className = "",
  padded = false,
  elevated = false,
  material = "medium",
  children,
}: CardProps) {
  const matClass = materialClasses[material] || materialClasses.medium;

  // Spring config: critically damped for UI, slight bounce for momentum interactions
  const springHover = { y: -4, scale: 1.005, transition: springConfig };
  const springTap = { scale: 0.985, transition: springQuick };

  return (
    <m.div
      className={`relative rounded-xl border overflow-hidden motion-safe ${padded ? "p-6" : "p-4"} ${matClass} ${className}`}
      whileHover={elevated ? springHover : { y: -2, transition: springConfig }}
      whileTap={springTap}
      layout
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
    <div className={`grid grid-cols-1 gap-1 ${className}`}>
      {title && (
        <h3 className="text-lg font-semibold tracking-tight font-heading">
          {title}
        </h3>
      )}
      {description && (
        <p className="text-sm text-muted-foreground font-sans">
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
    <div className={`mt-2 grid grid-cols-1 gap-4 ${className}`}>{children}</div>
  );
}

export function CardFooter({
  className = "",
  children,
}: HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
  return (
    <div
      className={`mt-4 flex flex-row items-center justify-between gap-2 border-t border-border/50 pt-4 ${className}`}
    >
      {children}
    </div>
  );
}