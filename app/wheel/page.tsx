import type { Metadata } from "next";
import { PrizeWheels } from "@/components/prize-wheel";

export const metadata: Metadata = { title: "Ruletas de premios — SKINOVA", description: "Gira las ruletas de premios con los giros que ganas jugando: probabilidades exactas a la vista, sin compras." };

export default function WheelPage() {
  return <PrizeWheels />;
}
