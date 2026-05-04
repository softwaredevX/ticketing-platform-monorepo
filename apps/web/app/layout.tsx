import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { GuestAccount } from "../components/GuestAccount";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Ticketing Platform",
  description: "Dynamic event ticketing with live pricing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <div className="appShell">
          <header className="topBar">
            <Link className="brandMark" href="/events">
              <span aria-hidden="true">TP</span>
              <strong>Ticketing Platform</strong>
            </Link>
            <nav className="topNav" aria-label="Primary navigation">
              <Link href="/events">Events</Link>
              <Link href="/my-bookings">Bookings</Link>
              <Link href="/admin/events/new">Create</Link>
            </nav>
            <GuestAccount />
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
