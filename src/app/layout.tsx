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
          <header className="z-20 flex items-center justify-between gap-4 border-b border-paper/10 bg-[#101011] px-5 py-3 lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col lg:items-stretch lg:justify-start lg:gap-0 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-5">
            <Link href="/" className="lg:mt-3 lg:mb-8 lg:px-3">
              <span className="font-display text-2xl leading-none tracking-[0.2em] lg:text-3xl">FUTÉ</span>
              <span className="mt-1 hidden text-xs whitespace-nowrap text-stone sm:block lg:text-sm">Project Change Desk</span>
            </Link>
            {/* On a phone this is a tab bar at the bottom of the screen. */}
            <nav className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-paper/12 bg-[#101011] px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:p-0">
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
              className="flex min-w-0 items-center gap-2.5 text-sm lg:mt-auto lg:flex-wrap lg:gap-3 lg:rounded-2xl lg:border lg:border-paper/12 lg:p-3"
            >
              {/* The organisation's own colour, from its settings. */}
              <span
                aria-hidden
                className="grid size-9 shrink-0 lg:size-10 place-items-center rounded-full font-semibold text-white ring-2 ring-paper/15"
                style={{ backgroundColor: user.organisation.brandColor }}
              >
                {user.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate font-medium">{user.name}</span>
                <span className="block truncate text-xs text-stone">{user.organisation.name}</span>
              </span>
              <button className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-paper/15 p-2.5 text-stone hover:border-lamp hover:text-lamp lg:w-full lg:px-3 lg:py-2">
                <Icon name="logout" className="size-4" /> <span className="max-lg:sr-only">Log out</span>
              </button>
            </form>
          </header>
        )}
        <main className={user ? "pb-16 lg:pb-0 lg:pl-60" : ""}>{children}</main>
        </MotionSettings>
      </body>
    </html>
  );
}
