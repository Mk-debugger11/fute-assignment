import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import "./globals.css";

export const metadata: Metadata = { title: "Project Change Desk" };

const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", weight: ["400", "500"] });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${newsreader.variable} ${instrument.variable}`}>
      <body>
        {user && (
          <header className="relative z-20 flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-paper/15 bg-ink px-6 py-4 text-sm">
            <Link href="/" className="flex items-center gap-3 font-display text-lg">
              {/* The organisation's own colour, from its settings. */}
              <span aria-hidden className="size-5" style={{ backgroundColor: user.organisation.brandColor }} />
              {user.organisation.name}
            </Link>
            <nav className="mr-auto flex flex-wrap gap-x-6 gap-y-1">
              <Link href="/" className="hover:text-lamp">Projects</Link>
              {can(user.role, "change:review") && <Link href="/reviews" className="hover:text-lamp">Pending review</Link>}
              <Link href="/approved" className="hover:text-lamp">Approved changes</Link>
              {user.department && <Link href="/alerts" className="hover:text-lamp">Alerts</Link>}
            </nav>
            <form action="/api/auth/logout" method="post" className="flex items-center gap-4">
              <span className="text-stone">{user.name}</span>
              <button className="cursor-pointer underline underline-offset-4 hover:text-lamp">Log out</button>
            </form>
          </header>
        )}
        <main>{children}</main>
      </body>
    </html>
  );
}
