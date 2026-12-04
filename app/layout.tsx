import type { Metadata, Viewport } from "next";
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
          <div className="bg-[#a3f65c]/[.07] px-4 py-1.5 text-center text-[11px] font-semibold text-[#c5eaa9]">
            Free fan-made simulator · fictional Nova Coins & drops · no purchases, withdrawals or trades · not affiliated with Valve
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
