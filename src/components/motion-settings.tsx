"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

// Follows the visitor's "reduce motion" setting everywhere.
export function MotionSettings({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}>{children}</MotionConfig>;
}
