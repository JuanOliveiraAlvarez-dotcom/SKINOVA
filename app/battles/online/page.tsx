import type { Metadata } from "next";
import { Suspense } from "react";
import { OnlineBattles } from "@/components/online-battles";

export const metadata: Metadata = {
  title: "Batallas online — SKINOVA",
  description: "Batallas de cajas 1 contra 1 y 2 contra 2 con jugadores reales. Rondas decididas en el servidor. Solo dólares demo, sin valor real."
};

export default function OnlineBattlesPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/[.03]" />}>
      <OnlineBattles />
    </Suspense>
  );
}
