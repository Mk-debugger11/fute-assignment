"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

export function NavLink({ href, icon, label, count }: { href: string; icon: IconName; label: string; count?: number }) {
  const path = usePathname();
  const active = href === "/" ? path === "/" : path.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-stone transition-colors hover:text-paper aria-[current]:text-paper"
    >
      {active && (
        // The same layoutId on every link makes the marker slide to the new page.
        <motion.span layoutId="nav" aria-hidden className="absolute inset-0 rounded-lg bg-linear-to-r from-lamp/18 to-transparent">
          <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-lamp" />
        </motion.span>
      )}
      <Icon name={icon} className={`relative size-5 ${active ? "text-lamp" : ""}`} />
      <span className="relative">{label}</span>
      {Boolean(count) && <span className="relative ml-auto rounded-full bg-lamp px-2 text-xs leading-5 font-semibold text-ink">{count}</span>}
    </Link>
  );
}
