import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = { title: "Project Change Desk" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body>
        {user && (
          <header
            className="flex items-center justify-between px-6 py-3 text-white"
            style={{ backgroundColor: user.organisation.brandColor }}
          >
            <Link href="/" className="font-semibold">
              {user.organisation.name} · Project Change Desk
            </Link>
            <form action="/api/auth/logout" method="post" className="flex items-center gap-4 text-sm">
              <span>
                {user.name} ({user.role.toLowerCase()})
              </span>
              <button className="underline">Log out</button>
            </form>
          </header>
        )}
        <main className="mx-auto max-w-3xl p-6">{children}</main>
      </body>
    </html>
  );
}
