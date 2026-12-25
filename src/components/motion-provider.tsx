"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import type { ReactNode } from "react";

/**
 * The app uses optimized `m.*` components from motion/react, which require a
 * LazyMotion feature bundle to run animations. Without it, enter animations
 * never run and elements stay stuck at their initial (opacity ~0) state.
 * `domAnimation` covers transform/opacity animation plus hover/tap gestures
 * (used by Button/Card) and AnimatePresence exit animations.
 *
 * `reducedMotion="user"` disables transform/layout animation for users who
 * prefer reduced motion while keeping opacity fades; components that need
 * finer control (chatbot) also check useReducedMotion themselves.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
