import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Barlow_Condensed, DM_Sans } from "next/font/google";
import "./globals.css";
import { DemoProvider } from "@/components/demo-store";
import { ActivityTicker, MobileNav, SiteFooter, Toasts, TopBar } from "@/components/site-chrome";
import { LangProvider, T } from "@/components/i18n";
import { AccountProvider, AccountSync } from "@/components/account";
import { JungleBackdrop } from "@/components/jungle";
import { AdminConsole } from "@/components/admin-console";
import { OnlineSettler } from "@/components/online-settler";

export const metadata: Metadata = {
  title: "SKINOVA — Simulador gratuito de cajas de CS2",
  description: "Simulador independiente y gratuito de apertura de cajas y colección de CS2. Saldo y drops de demostración sin valor real. Sin relación con Valve.",
  applicationName: "SKINOVA"
};

const display = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800", "900"], variable: "--font-display", display: "swap" });
const sans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans", display: "swap" });

export const viewport: Viewport = { themeColor: "#0a120d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${display.variable} ${sans.variable}`}>
      <body>
        <JungleBackdrop />
        <div className="relative z-[1]">
        <LangProvider>
        <DemoProvider>
        <AccountProvider>
          <AccountSync />
          <OnlineSettler />
          <div className="bg-[#e8ad3e]/[.07] px-4 py-1 text-center text-[11px] text-white/50"><T>{"Independent CS2 simulator · Demo dollars only — no purchases, withdrawals or real value · not affiliated with Valve ·"}</T>{" "}
            <Link href="/how-it-works" className="font-semibold text-[#e8ad3e] hover:underline"><T>{"How it works"}</T></Link>
          </div>
          <TopBar />
          <ActivityTicker />
          <main className="mx-auto min-h-[60vh] max-w-[1500px] px-4 pb-6 pt-6 lg:px-6">{children}</main>
          <SiteFooter />
          <MobileNav />
          <Toasts />
          <AdminConsole />
        </AccountProvider>
        </DemoProvider>
        </LangProvider>
        </div>
      </body>
    </html>
  );
}
