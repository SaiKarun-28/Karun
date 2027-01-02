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
  primary: "bg-primary text-primary-foreground px-5 py-2.5 font-semibold border border-primary hover:bg-[#D94314]",
  secondary: "bg-secondary text-secondary-foreground border border-border px-5 py-2.5 hover:border-foreground",
  outline: "bg-transparent text-foreground border border-foreground/25 px-5 py-2.5 hover:border-foreground hover:bg-secondary/60",
  ghost: "bg-transparent text-foreground px-5 py-2.5 hover:bg-secondary/70",
  destructive: "bg-destructive text-destructive-foreground border border-destructive px-5 py-2.5",
};

const sizes: Record<string, string> = {
  sm: "text-sm px-4 py-1.5 gap-1.5",
  default: "text-sm px-5 py-2.5 gap-2",
  lg: "text-base px-7 py-3 gap-2",
};

const springConfig = { type: "spring" as const, stiffness: 320, damping: 28, mass: 0.8 };

const variantHover: Record<string, object> = {
  primary: { y: -1 },
  secondary: { y: -1 },
  outline: { y: -1 },
  ghost: { y: -1 },
  destructive: { y: -1 },
};

const variantTap: Record<string, object> = {
  primary: { scale: 0.98 },
  secondary: { scale: 0.98 },
  outline: { scale: 0.98 },
  ghost: { scale: 0.98 },
  destructive: { scale: 0.98 },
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
      "relative inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible-ring disabled:opacity-50 disabled:pointer-events-none motion-safe";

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