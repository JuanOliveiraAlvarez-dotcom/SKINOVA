import type { Metadata } from "next";
import { LegalDoc, type LegalText } from "@/components/legal-doc";
import { LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidad — SKINOVA", description: "Qué datos guarda SKINOVA, para qué y cómo ejercer tus derechos." };

const es: LegalText = {
  title: "Política de privacidad",
  intro: "SKINOVA es un simulador gratuito. Pedimos los mínimos datos posibles: si no creas una cuenta, no recogemos ningún dato personal y tu perfil de demostración se queda solo en tu navegador.",
  sections: [
    { h: "Responsable", p: ["El responsable del tratamiento es SKINOVA, un proyecto independiente sin relación con Valve. Puedes contactarnos a través de {contact}."] },
    { h: "Qué datos guardamos", p: [
      "Solo si creas una cuenta:",
      ["Tu correo electrónico y tu contraseña (la contraseña se guarda cifrada; nadie puede leerla).", "Tu nombre de jugador.", "Tu partida de demostración: saldo ficticio, colección, nivel, misiones y estadísticas.", "Las fechas de alta y de último guardado."],
      "No pedimos tu nombre real, teléfono, dirección, datos bancarios ni documentos. No hay pagos de ningún tipo."
    ] },
    { h: "Para qué los usamos", p: [
      "Usamos tu correo únicamente para que puedas iniciar sesión, confirmar tu cuenta y recuperar tu contraseña. Nunca lo mostramos a otros jugadores, no enviamos publicidad y no vendemos ni cedemos datos a nadie.",
      "Tu partida se guarda para que puedas seguir jugando desde cualquier dispositivo. La base legal es la prestación del servicio que solicitas al crear la cuenta (art. 6.1.b del RGPD)."
    ] },
    { h: "Ranking público", p: ["Si tienes cuenta, tu nombre de jugador, nivel, valor de colección, cajas abiertas y mejor puntuación del minijuego aparecen en el ranking de jugadores. Tu correo nunca aparece. Puedes cambiar tu nombre en tu perfil en cualquier momento."] },
    { h: "Proveedores", p: [
      "Para funcionar usamos dos proveedores que tratan los datos solo siguiendo nuestras instrucciones:",
      ["Supabase: base de datos y sistema de inicio de sesión.", "Vercel: alojamiento de la web."],
      "Si alguno de ellos trata datos fuera del Espacio Económico Europeo, lo hace con las garantías previstas en el RGPD (cláusulas contractuales tipo)."
    ] },
    { h: "Cookies y almacenamiento local", p: ["No usamos cookies de publicidad ni de seguimiento, ni herramientas de analítica de terceros. Guardamos en tu navegador (almacenamiento local) tu perfil de invitado, tu idioma, tus preferencias de sonido y, si inicias sesión, tu sesión. Todo ello es necesario para que la web funcione."] },
    { h: "Cuánto tiempo", p: ["Conservamos tus datos mientras tengas la cuenta. Si la eliminas, se borran de inmediato tu acceso, tu partida y tu entrada en el ranking."] },
    { h: "Tus derechos", p: [
      "Puedes acceder, rectificar, suprimir y llevarte tus datos, y oponerte o limitar su tratamiento. Desde la página de tu cuenta puedes descargar todos tus datos y eliminar tu cuenta tú mismo, sin esperar a nadie. Para cualquier otra petición, escríbenos a través de {contact}.",
      "Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es)."
    ] },
    { h: "Edad mínima", p: ["Para crear una cuenta debes tener al menos 16 años. SKINOVA no usa dinero real en ningún caso."] }
  ]
};

const en: LegalText = {
  title: "Privacy policy",
  intro: "SKINOVA is a free simulator. We ask for as little data as possible: if you don't create an account, we collect no personal data and your demo profile stays in your browser only.",
  sections: [
    { h: "Who we are", p: ["The data controller is SKINOVA, an independent project not affiliated with Valve. You can contact us through {contact}."] },
    { h: "What we keep", p: [
      "Only if you create an account:",
      ["Your email address and your password (the password is stored hashed; nobody can read it).", "Your player name.", "Your demo save: fictional balance, collection, level, missions and stats.", "The dates you signed up and last saved."],
      "We never ask for your real name, phone, address, bank details or documents. There are no payments of any kind."
    ] },
    { h: "What we use it for", p: [
      "Your email is only used to let you sign in, confirm your account and reset your password. It is never shown to other players, we send no advertising and we never sell or share data.",
      "Your save is kept so you can carry on from any device. The legal basis is providing the service you ask for when you create the account (GDPR art. 6.1.b)."
    ] },
    { h: "Public ranking", p: ["With an account, your player name, level, collection value, cases opened and best minigame score appear in the player ranking. Your email never does. You can change your name on your profile at any time."] },
    { h: "Providers", p: [
      "We use two providers, who only process data on our instructions:",
      ["Supabase: database and sign-in system.", "Vercel: website hosting."],
      "If either processes data outside the European Economic Area, it does so with the safeguards the GDPR provides (standard contractual clauses)."
    ] },
    { h: "Cookies and local storage", p: ["We use no advertising or tracking cookies and no third-party analytics. Your browser's local storage keeps your guest profile, language, sound setting and, if you sign in, your session. All of it is needed for the site to work."] },
    { h: "How long", p: ["We keep your data while you have an account. Deleting it immediately removes your login, your save and your ranking entry."] },
    { h: "Your rights", p: [
      "You can access, correct, delete and take away your data, and object to or restrict its processing. Your account page lets you download all your data and delete your account yourself, right away. For anything else, reach us through {contact}.",
      "If you think we have mishandled your data, you can complain to your data protection authority (in Spain, the AEPD at aepd.es)."
    ] },
    { h: "Minimum age", p: ["You must be at least 16 to create an account. SKINOVA never uses real money."] }
  ]
};

export default function PrivacyPage() {
  return <LegalDoc es={es} en={en} updated={LEGAL_UPDATED} />;
}
