import { ImageResponse } from "next/og";
import { formatMoney } from "@/lib/economy";
import { type BattleView } from "@/lib/online-battles";
import { rpc } from "@/lib/supabase";

// Link-preview picture of a battle (1200×630): who plays, the stakes and, once it ends, the winner.
const clean = (s: string | null) => (s && /^[A-Za-z0-9]{1,40}$/.test(s) ? s : null);
const TEAM = ["#e8ad3e", "#4e9dff"];

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const url = new URL(req.url);
  const key = clean(url.searchParams.get("k")) ?? clean(url.searchParams.get("v"));
  let v: BattleView | null = null;
  try { v = clean(code) ? await rpc<BattleView>("battle_view", { p_code: code.toUpperCase(), p_key: key }) : null; } catch { v = null; }
  const logo = new URL("/brand/cobra.png", url.origin).toString();
  const finished = v?.status === "finished";
  const heading = !v ? "Batalla de cajas" : finished
    ? `¡${v.format === "2v2" ? (v.winner_team === 0 ? "Equipo oro" : "Equipo azul") : v.seats.find((s) => s.team === v!.winner_team)?.name ?? ""} gana!`
    : v.status === "waiting" ? "¡Únete a la batalla!" : "Batalla en directo";
  const teams = [0, 1].map((t) => (v?.seats ?? []).filter((s) => s.team === t));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(135deg,#0a120d 0%,#14201a 55%,#1d2a14 100%)", color: "#f1e3c6", padding: 56, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered into the preview image */}
          <img src={logo} width={84} height={84} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 8 }}>SKINOVA</div>
            <div style={{ fontSize: 22, color: "#9fb3a6" }}>{v ? `Batalla ${v.format} · ${v.mode === "crazy" ? "Loca" : "Clásica"} · ${v.cases.length} ronda${v.cases.length === 1 ? "" : "s"}` : "Batallas de cajas online"}</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 900, marginTop: 34, color: finished ? "#ffd23f" : "#f1e3c6" }}>{heading}</div>
        {v && (
          <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 26 }}>
            {teams.map((seats, t) => (
              <div key={t} style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, padding: 22, borderRadius: 24, border: `3px solid ${TEAM[t]}`, background: v!.winner_team === t && finished ? "rgba(255,210,63,.12)" : "rgba(0,0,0,.25)" }}>
                {seats.length ? seats.map((s) => (
                  <div key={s.seat} style={{ display: "flex", justifyContent: "space-between", fontSize: 32 }}>
                    <span style={{ color: TEAM[t], fontWeight: 800 }}>{s.name}{s.bot ? " (bot)" : ""}</span>
                    {finished && <span style={{ fontWeight: 800 }}>{formatMoney(s.total ?? 0)}</span>}
                  </div>
                )) : <div style={{ fontSize: 32, color: "#9fb3a6" }}>Asiento libre</div>}
              </div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", fontSize: 26, color: "#9fb3a6" }}>
          <span>{v ? (finished ? `Bote ${formatMoney(v.pot ?? 0)}` : `Entrada ${formatMoney(v.cost)}`) : "Gratis"} · dólares demo, sin valor real</span>
          <span style={{ color: "#e8ad3e", fontWeight: 800 }}>{v ? `#${v.code}` : ""}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": finished ? "public, max-age=86400" : "public, max-age=30" } }
  );
}
