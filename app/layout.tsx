import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SKINOVA — Open. Collect. Compete.",
  description: "A free CS2 collection simulator. Discover cases, collect iconic finishes and compete with friends.",
  applicationName: "SKINOVA"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
