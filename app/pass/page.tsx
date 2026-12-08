import type { Metadata } from "next";
import { BattlePass } from "@/components/battle-pass";

export const metadata: Metadata = { title: "Pase de batalla — SKINOVA", description: "Pase de batalla gratuito por temporadas: sube de nivel jugando y consigue saldo demo, aperturas gratis, objetos y títulos." };

export default function PassPage() {
  return <BattlePass />;
}
