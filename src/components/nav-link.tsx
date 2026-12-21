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
      className="relative flex flex-col items-center gap-1 rounded-lg pt-2.5 pb-2 text-[0.6875rem] text-stone transition-colors hover:text-paper aria-[current]:text-paper lg:flex-row lg:gap-3 lg:px-3 lg:py-2.5 lg:text-base"
    >
      {active && (
        // The same layoutId on every link makes the marker slide to the new page.
        <motion.span layoutId="nav" aria-hidden className="absolute inset-0 rounded-lg lg:bg-paper/7">
          <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-lamp lg:inset-x-auto lg:inset-y-2 lg:left-0 lg:h-auto lg:w-0.5" />
        </motion.span>
      )}
      <Icon name={icon} className={`relative size-5 ${active ? "text-lamp" : ""}`} />
      <span className="relative">{label}</span>
      {Boolean(count) && <span className="absolute top-1 left-1/2 ml-1.5 rounded-full bg-lamp px-1.5 text-[0.6875rem] leading-4 font-semibold text-ink lg:static lg:ml-auto lg:px-2 lg:text-xs lg:leading-5">{count}</span>}
    </Link>
  );
}
