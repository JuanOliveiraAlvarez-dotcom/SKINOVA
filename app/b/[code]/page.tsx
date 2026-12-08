import type { Metadata } from "next";
import { BattleLinkRedirect } from "@/components/battle-link-redirect";
import { formatMoney } from "@/lib/economy";
import { type BattleView } from "@/lib/online-battles";
import { rpc } from "@/lib/supabase";

// Short share link for a battle (/b/CODE?k=invite or ?v=spectator). Link previews (WhatsApp, Telegram, X…)
// read the title and picture from here; people are sent on to the battle room.
type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ k?: string; v?: string }> };

const clean = (s: string | undefined) => (s && /^[A-Za-z0-9]{1,40}$/.test(s) ? s : undefined);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { code } = await params;
  const q = await searchParams;
  const c = clean(code)?.toUpperCase();
  const key = clean(q.k) ?? clean(q.v);
  let title = "Batalla de cajas — SKINOVA";
  let description = "Batallas de cajas online con dólares demo: sin compras, sin retiradas y sin valor real.";
  if (c) {
    try {
      const v = await rpc<BattleView>("battle_view", { p_code: c, p_key: key ?? null });
      const names = v.seats.map((s) => (s.bot ? `${s.name} (bot)` : s.name)).join(" vs ");
      if (v.status === "finished") {
        const won = v.seats.filter((s) => s.team === v.winner_team).map((s) => s.name);
        const winners = won.join(" y ");
        title = `${winners} ${won.length > 1 ? "ganan" : "gana"} una batalla ${v.format} · ${formatMoney(v.pot ?? 0)}`;
        description = `${names} · ${v.cases.length} ronda${v.cases.length === 1 ? "" : "s"} · resultado decidido en el servidor. Dólares demo sin valor real.`;
      } else if (v.status === "waiting") {
        title = q.k ? `Te invitan a una batalla ${v.format} en SKINOVA` : `Batalla ${v.format} abierta en SKINOVA`;
        description = `${v.seats.length}/${v.format === "2v2" ? 4 : 2} jugadores · ${v.cases.length} ronda${v.cases.length === 1 ? "" : "s"} · entrada ${formatMoney(v.cost)} en dólares demo.`;
      } else {
        title = `Batalla ${v.format} en SKINOVA: ${names}`;
        description = `${v.cases.length} ronda${v.cases.length === 1 ? "" : "s"} · entrada ${formatMoney(v.cost)} en dólares demo. Míralo en directo como espectador.`;
      }
    } catch { /* unknown or private battle: generic preview */ }
  }
  const og = `/b/${c ?? "X"}/og${key ? `?${q.k ? "k" : "v"}=${key}` : ""}`;
  return {
    title, description,
    openGraph: { title, description, siteName: "SKINOVA", type: "website", images: [{ url: og, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [og] },
    robots: { index: false }
  };
}

export default async function BattleShortLink({ params, searchParams }: Props) {
  const { code } = await params;
  const q = await searchParams;
  const c = clean(code)?.toUpperCase() ?? "";
  const k = clean(q.k);
  const v = clean(q.v);
  const to = `/battles/online?b=${c}${k ? `&k=${k}` : v ? `&v=${v}` : ""}`;
  return <BattleLinkRedirect to={to} />;
}
