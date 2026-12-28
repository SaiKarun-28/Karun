"use client";

import { forwardRef } from "react";
import { m, type HTMLMotionProps } from "motion/react";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "onAnimationStart" | "onAnimationComplete" | "whileHover" | "whileTap"> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "destructive";
  size?: "sm" | "default" | "lg";
  asChild?: boolean;
  whileHover?: HTMLMotionProps<"button">["whileHover"];
  whileTap?: HTMLMotionProps<"button">["whileTap"];
}

const variants: Record<string, string> = {
  primary: "bg-primary text-primary-foreground px-5 py-2.5 font-semibold border border-transparent",
  secondary: "bg-secondary text-secondary-foreground border border-border px-5 py-2.5",
  outline: "bg-transparent text-foreground border border-border px-5 py-2.5",
  ghost: "bg-transparent text-foreground px-5 py-2.5",
  destructive: "bg-destructive text-destructive-foreground border border-destructive px-5 py-2.5",
};

const sizes: Record<string, string> = {
  sm: "text-sm px-4 py-1.5 gap-1.5",
  default: "text-base px-5 py-2.5 gap-2",
  lg: "text-lg px-6 py-3 gap-2",
};

/* Apple-style spring configurations:
   - Default UI: critically damped (damping: 1, response: 0.35)
   - Press feedback: instant response, no bounce
   - Hover: subtle lift with spring
*/
const springConfig = { type: "spring" as const, stiffness: 300, damping: 25, mass: 0.8 };

const variantHover: Record<string, object> = {
  primary: { boxShadow: "0 0 0 1px rgba(20,184,166,0.4), 0 8px 32px -8px rgba(20,184,166,0.28)", scale: 1.01, y: -1 },
  secondary: { backgroundColor: "var(--muted)", borderColor: "rgba(20,184,166,0.35)", scale: 1.01, y: -1 },
  outline: { backgroundColor: "var(--muted)", borderColor: "rgba(20,184,166,0.45)", scale: 1.01, y: -1 },
  ghost: { backgroundColor: "var(--muted)", scale: 1.01, y: -1 },
  destructive: { backgroundColor: "rgba(239,68,68,0.9)", scale: 1.01, y: -1 },
};

const variantTap: Record<string, object> = {
  primary: { boxShadow: "0 0 0 1px rgba(20,184,166,0.3), 0 2px 8px -2px rgba(20,184,166,0.2)", scale: 0.97 },
  secondary: { backgroundColor: "var(--muted)", scale: 0.97 },
  outline: { backgroundColor: "var(--muted)", scale: 0.97 },
  ghost: { backgroundColor: "var(--muted)", scale: 0.97 },
  destructive: { backgroundColor: "rgba(239,68,68,0.8)", scale: 0.97 },
};

const Comp = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "primary",
      size = "default",
      asChild = false,
      children,
      disabled,
      whileHover: propWhileHover,
      whileTap: propWhileTap,
      ...props
    },
    ref
  ) => {
    const Tag = asChild ? m.span : m.button;

    const base =
      "relative inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible-ring disabled:opacity-50 disabled:pointer-events-none motion-safe";

    const vHover = variantHover[variant] || variantHover.primary;
    const vTap = variantTap[variant] || variantTap.primary;

    return (
      <Tag
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        disabled={disabled}
        whileHover={(propWhileHover ?? vHover) as HTMLMotionProps<"button">["whileHover"]}
        whileTap={(propWhileTap ?? vTap) as HTMLMotionProps<"button">["whileTap"]}
        transition={springConfig}
        {...props}
      >
        {children}
      </Tag>
    );
  }
);

Comp.displayName = "Button";

export { Comp as Button };