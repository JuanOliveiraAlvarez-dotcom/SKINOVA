import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { DemoProvider } from "@/components/demo-store";
import { ActivityTicker, MobileNav, SiteFooter, Toasts, TopBar } from "@/components/site-chrome";
import { LangProvider, T } from "@/components/i18n";

export const metadata: Metadata = {
  title: "SKINOVA — Simulador gratuito de cajas de CS2",
  description: "Simulador independiente y gratuito de apertura de cajas y colección de CS2. Saldo y drops de demostración sin valor real. Sin relación con Valve.",
  applicationName: "SKINOVA"
};

export const viewport: Viewport = { themeColor: "#0d0e14", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <LangProvider>
        <DemoProvider>
          <div className="bg-[#ffa31a]/[.07] px-4 py-1 text-center text-[11px] text-white/50"><T>{"Independent CS2 simulator · Demo dollars only — no purchases, withdrawals or real value · not affiliated with Valve ·"}</T>{" "}
            <Link href="/how-it-works" className="font-semibold text-[#ffa31a] hover:underline"><T>{"How it works"}</T></Link>
          </div>
          <TopBar />
          <ActivityTicker />
          <main className="mx-auto min-h-[60vh] max-w-[1500px] px-4 pb-6 pt-6 lg:px-6">{children}</main>
          <SiteFooter />
          <MobileNav />
          <Toasts />
        </DemoProvider>
        </LangProvider>
      </body>
    </html>
  );
}
