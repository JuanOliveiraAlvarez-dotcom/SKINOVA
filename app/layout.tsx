import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { DemoProvider } from "@/components/demo-store";
import { ActivityTicker, MobileNav, SiteFooter, Toasts, TopBar } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "SKINOVA — Free CS2 case simulator",
  description: "A free, independent CS2 case-opening and collection simulator. Demo balance and drops with no real value. Not affiliated with Valve.",
  applicationName: "SKINOVA"
};

export const viewport: Viewport = { themeColor: "#0d0e14", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <DemoProvider>
          <div className="bg-[#ffa31a]/[.07] px-4 py-1 text-center text-[11px] text-white/50">
            Independent CS2 simulator · Nova Coins demo only — no purchases, withdrawals or real value · not affiliated with Valve ·{" "}
            <Link href="/how-it-works" className="font-semibold text-[#ffa31a] hover:underline">How it works</Link>
          </div>
          <TopBar />
          <ActivityTicker />
          <main className="mx-auto min-h-[60vh] max-w-[1500px] px-4 pb-6 pt-6 lg:px-6">{children}</main>
          <SiteFooter />
          <MobileNav />
          <Toasts />
        </DemoProvider>
      </body>
    </html>
  );
}
