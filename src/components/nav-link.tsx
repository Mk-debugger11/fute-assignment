"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

export function NavLink({ href, icon, label, count }: { href: string; icon: IconName; label: string; count?: number }) {
  const active = usePathname() === href;
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className="nav-link">
      <Icon name={icon} />
      {label}
      {Boolean(count) && <span className="ml-auto rounded-full bg-lamp px-2 text-sm font-semibold text-ink">{count}</span>}
    </Link>
  );
}
