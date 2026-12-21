import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { NavLink } from "@/components/nav-link";
import { listPending } from "@/lib/decisions";
import { can } from "@/lib/permissions";
import { listProjects } from "@/lib/projects";
import "./globals.css";

export const metadata: Metadata = { title: "Project Change Desk" };

const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", weight: ["400", "500"] });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const projects = user ? await listProjects(user) : [];
  const reviewer = user && can(user.role, "change:review");

  return (
    <html lang="en" className={`${newsreader.variable} ${instrument.variable}`}>
      <body>
        {user && (
          <header className="z-20 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-lamp/15 bg-[#111112] p-4 lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-5">
            <Link href="/" className="lg:mt-3 lg:mb-8 lg:px-3">
              <span className="font-display text-3xl tracking-[0.2em]">FUTÉ</span>
              <span className="block text-sm text-stone">Project Change Desk</span>
            </Link>
            <nav className="order-last flex w-full flex-wrap gap-1 text-sm lg:order-none lg:flex-col lg:text-base">
              <NavLink href="/" icon="home" label="Overview" />
              {reviewer && <NavLink href="/reviews" icon="clock" label="Review" count={(await listPending(user)).length} />}
              <NavLink href="/approved" icon="check" label="Approved" />
              {user.department && <NavLink href="/alerts" icon="bell" label="Alerts" />}
              {projects.length > 1 && projects.map((p) => <NavLink key={p.id} href={`/projects/${p.id}`} icon="building" label={p.name} />)}
            </nav>
            <form action="/api/auth/logout" method="post" className="ml-auto text-sm lg:mt-auto lg:ml-0 lg:rounded-xl lg:border lg:border-paper/15 lg:p-4">
              <p className="flex items-center gap-2">
                {/* The organisation's own colour, from its settings. */}
                <span aria-hidden className="size-3 rounded-full" style={{ backgroundColor: user.organisation.brandColor }} />
                {user.organisation.name}
              </p>
              <p className="text-stone lg:mt-1">
                {user.name}, <button className="cursor-pointer underline underline-offset-4 hover:text-lamp">Log out</button>
              </p>
            </form>
          </header>
        )}
        <main className={user ? "lg:pl-60" : ""}>{children}</main>
      </body>
    </html>
  );
}
