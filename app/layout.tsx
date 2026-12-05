import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { DemoProvider } from "@/components/demo-store";
import { ActivityTicker, MobileNav, SiteFooter, Toasts, TopBar } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "SKINOVA — Free CS2 case simulator",
  description: "A free, independent CS2 case-opening and collection simulator. Fictional Nova Coins and drops with no monetary value. Not affiliated with Valve.",
  applicationName: "SKINOVA"
};

export const viewport: Viewport = { themeColor: "#0b0e0c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <DemoProvider>
          <div className="border-b border-white/[.05] bg-[#080a09] px-4 py-1.5 text-center text-[11px] text-white/45">
            Independent CS2 simulator · Nova Coins are free and have no monetary value · no purchases, withdrawals or trades · not affiliated with Valve ·{" "}
            <Link href="/how-it-works" className="font-semibold text-[#a3f65c] hover:underline">How it works</Link>
          </div>
          <TopBar />
          <ActivityTicker />
          <main className="mx-auto min-h-[60vh] max-w-[1400px] px-4 pb-6 pt-6 lg:px-6">{children}</main>
          <SiteFooter />
          <MobileNav />
          <Toasts />
        </DemoProvider>
      </body>
    </html>
  );
}
