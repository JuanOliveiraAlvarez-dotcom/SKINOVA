import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tu cuenta — SKINOVA",
  description: "Crea una cuenta gratuita de SKINOVA con tu correo para guardar tu progreso de demostración en la nube y aparecer en el ranking."
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
