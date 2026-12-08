"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { T } from "@/components/i18n";

/** Sends a short battle link on to the battle room (link-preview robots stay on the page and read its preview). */
export function BattleLinkRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return (
    <div className="grid min-h-[40vh] place-items-center text-center">
      <Link href={to} className="rounded-xl bg-[#e8ad3e] px-5 py-3 text-sm font-black uppercase text-[#1a1306]"><T>{"Open the battle"}</T></Link>
    </div>
  );
}
