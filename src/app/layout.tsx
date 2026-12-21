import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icon";
import { MotionSettings } from "@/components/motion-settings";
import { NavLink } from "@/components/nav-link";
import { listPending } from "@/lib/decisions";
import { can } from "@/lib/permissions";
import "./globals.css";

export const metadata: Metadata = { title: "Project Change Desk" };

const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", weight: ["400", "500"] });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const reviewer = user && can(user.role, "change:review");

  return (
    <html lang="en" className={`${newsreader.variable} ${instrument.variable}`}>
      <body>
        <MotionSettings>
        {user && (
          <header className="z-20 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-paper/10 bg-[#101011] p-4 lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-5">
            <Link href="/" className="lg:mt-3 lg:mb-8 lg:px-3">
              <span className="font-display text-3xl tracking-[0.2em]">FUTÉ</span>
              <span className="block text-sm text-stone">Project Change Desk</span>
            </Link>
            <nav className="order-last flex w-full flex-wrap gap-1 text-sm lg:order-none lg:flex-col lg:text-base">
              <NavLink href="/" icon="home" label="Overview" />
              <NavLink href="/projects" icon="layers" label="Projects" />
              {reviewer && <NavLink href="/reviews" icon="clock" label="Review" count={(await listPending(user)).length} />}
              <NavLink href="/approved" icon="check" label="Approved" />
              {user.department && <NavLink href="/alerts" icon="bell" label="Alerts" />}
              <NavLink href="/organisation" icon="building" label="Organisation" />
            </nav>
            <form
              action="/api/auth/logout"
              method="post"
              className="ml-auto flex items-center gap-3 text-sm lg:mt-auto lg:flex-wrap lg:ml-0 lg:rounded-2xl lg:border lg:border-paper/12 lg:p-3"
            >
              {/* The organisation's own colour, from its settings. */}
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-paper/15"
                style={{ backgroundColor: user.organisation.brandColor }}
              >
                {user.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate font-medium">{user.name}</span>
                <span className="block truncate text-xs text-stone">{user.organisation.name}</span>
              </span>
              <button className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-paper/15 px-3 py-2 text-stone hover:border-lamp hover:text-lamp lg:w-full">
                <Icon name="logout" className="size-4" /> Log out
              </button>
            </form>
          </header>
        )}
        <main className={user ? "lg:pl-60" : ""}>{children}</main>
        </MotionSettings>
      </body>
    </html>
  );
}
