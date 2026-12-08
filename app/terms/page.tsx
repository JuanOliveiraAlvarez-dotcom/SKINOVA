import type { Metadata } from "next";
import { LegalDoc, type LegalText } from "@/components/legal-doc";
import { LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = { title: "Términos de uso — SKINOVA", description: "Condiciones de uso del simulador gratuito SKINOVA." };

const es: LegalText = {
  title: "Términos de uso",
  intro: "Al usar SKINOVA aceptas estas condiciones. Son cortas a propósito: SKINOVA es un simulador gratuito y de entretenimiento.",
  sections: [
    { h: "Qué es SKINOVA", p: ["SKINOVA es un simulador independiente de apertura de cajas y colección de CS2. No tiene relación con Valve ni está respaldado por Valve. Los nombres, imágenes y diseños de CS2 pertenecen a sus propietarios."] },
    { h: "Solo dinero de demostración", p: [
      "El saldo en dólares, las cajas, los objetos y los premios son ficticios y no tienen valor real:",
      ["No se pueden comprar, depositar, retirar, intercambiar, transferir ni enviar a Steam.", "Los valores de mercado que se muestran son referencias aproximadas, solo informativas, y nunca una oferta de compra o venta.", "Cada caja muestra sus probabilidades antes de abrirla y devuelve, de media, menos de lo que cuesta. Una probabilidad no es una garantía."]
    ] },
    { h: "Tu cuenta", p: [
      "La cuenta es gratuita y opcional. Eres responsable de mantener segura tu contraseña. Debes tener al menos 16 años para crearla.",
      "Puedes eliminar tu cuenta cuando quieras desde la página de tu cuenta."
    ] },
    { h: "Uso correcto", p: [
      "No está permitido:",
      ["Usar nombres de jugador ofensivos, que suplanten a otra persona o que incluyan datos personales.", "Manipular el juego, el ranking o el servicio, ni usar programas automáticos para jugar.", "Intentar acceder a cuentas o datos de otras personas."],
      "Podemos cambiar nombres inadecuados, retirar entradas del ranking o cerrar cuentas que incumplan estas normas."
    ] },
    { h: "Bots y ranking", p: ["Los rivales de las batallas, el feed en directo y parte del ranking son bots simulados, siempre marcados como tales. El ranking de jugadores reales usa los datos que guarda cada partida y puede reiniciarse en cualquier momento."] },
    { h: "El servicio", p: ["Ofrecemos SKINOVA tal cual, sin garantías de disponibilidad continua. Podemos cambiar funciones, el equilibrio del juego o estas condiciones; si el cambio es importante, lo avisaremos en la web. Como es un servicio gratuito sin valor económico, en la medida que permita la ley no respondemos de la pérdida de progreso de demostración."] },
    { h: "Contacto", p: ["Para cualquier duda, escríbenos a través de {contact}. Estas condiciones se rigen por la ley española."] }
  ]
};

const en: LegalText = {
  title: "Terms of use",
  intro: "By using SKINOVA you accept these terms. They are short on purpose: SKINOVA is a free simulator made for fun.",
  sections: [
    { h: "What SKINOVA is", p: ["SKINOVA is an independent CS2 case-opening and collection simulator. It is not affiliated with or endorsed by Valve. CS2 names, images and designs belong to their owners."] },
    { h: "Demo money only", p: [
      "The dollar balance, cases, items and prizes are fictional and have no real value:",
      ["They cannot be bought, deposited, withdrawn, traded, transferred or sent to Steam.", "Market values shown are approximate references for information only, never an offer to buy or sell.", "Every case shows its odds before opening and returns less than its price on average. A probability is not a guarantee."]
    ] },
    { h: "Your account", p: [
      "The account is free and optional. You are responsible for keeping your password safe. You must be at least 16 to create one.",
      "You can delete your account at any time from your account page."
    ] },
    { h: "Fair use", p: [
      "You may not:",
      ["Use player names that are offensive, impersonate someone or contain personal data.", "Tamper with the game, the ranking or the service, or use automated programs to play.", "Try to access other people's accounts or data."],
      "We may change unsuitable names, remove ranking entries or close accounts that break these rules."
    ] },
    { h: "Bots and ranking", p: ["Battle opponents, the live feed and part of the ranking are simulated bots, always labelled as such. The real-player ranking uses the data each save holds and may be reset at any time."] },
    { h: "The service", p: ["SKINOVA is provided as is, without a guarantee of continuous availability. We may change features, game balance or these terms; important changes will be announced on the site. As a free service with no monetary value, to the extent the law allows we are not liable for lost demo progress."] },
    { h: "Contact", p: ["For any question, reach us through {contact}. These terms are governed by Spanish law."] }
  ]
};

export default function TermsPage() {
  return <LegalDoc es={es} en={en} updated={LEGAL_UPDATED} />;
}
