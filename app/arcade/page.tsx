import type { Metadata } from "next";
import { TargetRush } from "@/components/target-rush";
import { T } from "@/components/i18n";

export const metadata: Metadata = { title: "Arcade: Target rush — SKINOVA", description: "Campo de tiro gratuito: derriba bots de entrenamiento durante 30 segundos con la pistola del campo y gana saldo de demostración según tu puntuación." };

export default function ArcadePage() {
  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#ffa31a]"><T>{"Arcade"}</T></p>
        <h1 className="display text-4xl font-black md:text-5xl"><T>{"Target rush"}</T></h1>
        <p className="max-w-2xl text-white/55"><T>{"A free shooting range between cases: take down training bots for 30 seconds. Your score decides the reward — always shown up front, no luck and no entry cost."}</T></p>
      </header>
      <TargetRush />
    </div>
  );
}
