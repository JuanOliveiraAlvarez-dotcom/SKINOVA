"use client";

// Admin command console. It only appears for accounts the database confirms as administrators (public.is_admin).
// Commands change the admin's own demo profile (demo dollars, items, level, pass…) or moderate the public ranking
// through the server-checked admin functions. Opens with the º / ` key or the floating button.
import { useCallback, useEffect, useRef, useState } from "react";
import { Terminal, X } from "lucide-react";
import { useAccount } from "@/components/account";
import { caseById, skinById, useDemo, type AdminOp } from "@/components/demo-store";
import { db, type AdminRow } from "@/lib/supabase";
import { cases, skins } from "@/lib/data/catalog";
import { formatMoney } from "@/lib/economy";
import { tierOf, type Tier } from "@/lib/odds";
import { levelFromXp } from "@/lib/progression";
import { PASS_TIERS, passTier, seasonKey } from "@/lib/battle-pass";

type Line = { text: string; tone: "in" | "out" | "ok" | "err" };

const HELP = [
  "COMANDOS (también en inglés entre paréntesis)",
  "  ayuda (help)                       esta lista",
  "  estado (status)                    saldo, nivel, objetos y pase",
  "  dinero <n> (money)                 suma n dólares demo · dinero =n fija el saldo · dinero -n resta",
  "  xp <n>                             suma XP (paga las recompensas de nivel)",
  "  nivel <n> (level)                  pone tu nivel en n",
  "  pase <n> (pass)                    pone el pase de batalla en el nivel n (0-30)",
  "  dar <búsqueda> [xN] (give)         añade un objeto · dar oro|encubierto|clasificado|restringido|milspec [xN] da uno al azar",
  "  buscar <texto> (find)              busca objetos del catálogo",
  "  caja <búsqueda> [n] (case)         añade n aperturas gratis de esa caja",
  "  titulo <texto> (title)             crea y muestra un título de perfil",
  "  ruleta [dorada] [n] (spins)        añade n giros de la ruleta básica o de la dorada",
  "  diario (daily)                     reinicia misiones, entrada diaria, recarga y rondas del arcade",
  "  jugadores (players)                lista las cuentas reales",
  "  ocultar <nombre|yo> (hide)         oculta a un jugador del ranking público",
  "  mostrar <nombre|yo> (show)         lo vuelve a mostrar",
  "  limpiar (clear)                    vacía la consola",
  "Tus cambios solo afectan a tu perfil demo. Al usar comandos de economía tu cuenta se oculta del ranking público."
];

const tierWords: Record<string, Tier> = {
  oro: "Gold", gold: "Gold", dorado: "Gold", cuchillo: "Gold", knife: "Gold",
  encubierto: "Covert", covert: "Covert", rojo: "Covert",
  clasificado: "Classified", classified: "Classified", rosa: "Classified",
  restringido: "Restricted", restricted: "Restricted", morado: "Restricted",
  milspec: "Mil-Spec", "mil-spec": "Mil-Spec", azul: "Mil-Spec"
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[|★]/g, " ").replace(/\s+/g, " ").trim();
const skinIndex = skins.map((s) => ({ s, key: norm(`${s.weapon} ${s.name}`) }));
const caseIndex = cases.map((c) => ({ c, key: norm(c.name) }));

function findSkins(q: string) {
  const words = norm(q).split(" ").filter(Boolean);
  if (!words.length) return [];
  return skinIndex.filter(({ key }) => words.every((w) => key.includes(w))).map(({ s }) => s).sort((a, b) => a.weapon.length + a.name.length - (b.weapon.length + b.name.length));
}
function findCases(q: string) {
  const words = norm(q).split(" ").filter(Boolean);
  return caseIndex.filter(({ c, key }) => c.id === q.trim() || words.every((w) => key.includes(w))).map(({ c }) => c);
}
/** Splits a trailing "x5" / "5" count off the arguments. */
function countOf(args: string, max: number, fallback = 1): [string, number] {
  const m = args.match(/^(.*?)\s+x?(\d+)$/i);
  if (!m) return [args, fallback];
  return [m[1], Math.max(1, Math.min(max, Number(m[2])))];
}
/** Dollars as typed ("1500", "1.500,50", "1,500.5") → cents. */
function cents(raw: string): number | null {
  const t = raw.replace(/[$\s]/g, "");
  const clean = /,\d{1,2}$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  const n = Number(clean);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export function AdminConsole() {
  const { user, session } = useAccount();
  const { state, adminRun } = useDemo();
  const [admin, setAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ text: "Consola de administración de SKINOVA. Escribe «ayuda» para ver los comandos.", tone: "out" }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const history = useRef<string[]>([]);
  const cursor = useRef(-1);
  const hiddenSelf = useRef(false);
  const players = useRef<AdminRow[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // Ask the database whether this account is an administrator.
  useEffect(() => {
    let live = true;
    setAdmin(false);
    hiddenSelf.current = false;
    players.current = null;
    if (!user) { setOpen(false); return; }
    void (async () => {
      const s = await session();
      if (!s) return;
      try { const ok = await db.isAdmin(s); if (live) setAdmin(ok); } catch { /* not an admin or offline */ }
    })();
    return () => { live = false; };
  }, [user, session]);

  // º / ` toggles the console (not while typing in another field); Escape closes it.
  useEffect(() => {
    if (!admin) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const own = el === inputRef.current;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable) && (!own || !!inputRef.current?.value);
      if (e.code === "Backquote" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [admin]);

  useEffect(() => { if (open) window.setTimeout(() => inputRef.current?.focus(), 30); }, [open]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [lines, open]);

  const print = useCallback((text: string | string[], tone: Line["tone"] = "out") => {
    const list = Array.isArray(text) ? text : [text];
    setLines((l) => [...l, ...list.map((t) => ({ text: t, tone }))].slice(-300));
  }, []);

  const loadPlayers = async (refresh = false) => {
    const s = await session();
    if (!s) throw new Error("Tu sesión ha caducado. Vuelve a iniciar sesión.");
    if (!players.current || refresh) players.current = await db.adminPlayers(s);
    return { s, rows: players.current };
  };

  /** Economy commands keep the public ranking fair: the admin's own row is hidden once. */
  const economy = async (op: AdminOp, done: string) => {
    adminRun(op);
    print(done, "ok");
    if (hiddenSelf.current || !user) return;
    hiddenSelf.current = true;
    try {
      const s = await session();
      if (s) { await db.adminSetHidden(s, s.user.id, true); print("Tu cuenta queda oculta del ranking público mientras uses comandos (escribe «mostrar yo» para volver a aparecer)."); }
    } catch { /* the change itself is already applied */ }
  };

  const run = async (raw: string) => {
    const line = raw.trim();
    if (!line) return;
    print(`> ${line}`, "in");
    const [cmdRaw, ...rest] = line.split(/\s+/);
    const cmd = norm(cmdRaw);
    const args = rest.join(" ");
    try {
      switch (cmd) {
        case "ayuda": case "help": case "?": print(HELP); break;
        case "limpiar": case "clear": case "cls": setLines([]); break;
        case "estado": case "status": {
          const lv = levelFromXp(state.xp);
          const pass = state.pass?.season === seasonKey() ? state.pass : null;
          print([
            `Saldo: ${formatMoney(state.coins)} · Nivel ${lv.level} (${lv.into}/${lv.needed} XP)`,
            `Objetos: ${state.inventory.length} · Aperturas gratis: ${Object.values(state.freeCases ?? {}).reduce((a, b) => a + b, 0)}`,
            `Pase: nivel ${pass ? passTier(pass.xp) : 0}/${PASS_TIERS} · Título: ${state.title ?? "ninguno"}`
          ]);
          break;
        }
        case "dinero": case "money": case "saldo": case "balance": {
          const set = args.startsWith("=");
          const amount = cents(set ? args.slice(1) : args);
          if (amount === null || !args) { print("Uso: dinero 5000 · dinero =1000 · dinero -200", "err"); break; }
          if (Math.abs(amount) > 100_000_000_00) { print("Máximo 100.000.000 $ por comando.", "err"); break; }
          if (set) await economy({ kind: "setCoins", amount: Math.max(0, amount) }, `Saldo fijado en ${formatMoney(Math.max(0, amount))}.`);
          else await economy({ kind: "coins", amount: Math.max(-state.coins, amount) }, `${amount >= 0 ? "+" : ""}${formatMoney(Math.max(-state.coins, amount))} de saldo demo.`);
          break;
        }
        case "xp": {
          const n = Math.round(Number(args));
          if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) { print("Uso: xp 500 (1 - 1.000.000)", "err"); break; }
          await economy({ kind: "xp", amount: n }, `+${n} XP.`);
          break;
        }
        case "nivel": case "level": case "lvl": {
          const n = Math.round(Number(args));
          if (!Number.isFinite(n) || n < 1 || n > 500) { print("Uso: nivel 25 (1 - 500)", "err"); break; }
          await economy({ kind: "level", level: n }, `Nivel fijado en ${n}.`);
          break;
        }
        case "pase": case "pass": {
          const n = Math.round(Number(args));
          if (!Number.isFinite(n) || n < 0 || n > PASS_TIERS) { print(`Uso: pase 15 (0 - ${PASS_TIERS})`, "err"); break; }
          await economy({ kind: "pass", tier: n }, `Pase de batalla en el nivel ${n}. Reclama los premios en /pass.`);
          break;
        }
        case "dar": case "give": case "item": {
          const [query, count] = countOf(args, 50);
          if (!query) { print("Uso: dar karambit fade · dar oro x3", "err"); break; }
          const tier = tierWords[norm(query)];
          let ids: string[];
          if (tier) {
            const pool = skins.filter((s) => tierOf(s) === tier);
            ids = Array.from({ length: count }, () => pool[Math.floor(Math.random() * pool.length)].id);
          } else {
            const found = findSkins(query);
            if (!found.length) { print(`No hay ningún objeto que coincida con «${query}». Prueba «buscar ${query}».`, "err"); break; }
            ids = Array.from({ length: count }, () => found[0].id);
            if (found.length > 1) print(`${found.length} coincidencias; uso la primera. Afina la búsqueda si no es la que querías.`);
          }
          const names = [...new Set(ids)].map((id) => { const s = skinById.get(id)!; return `${s.weapon} | ${s.name}`; });
          await economy({ kind: "items", skinIds: ids }, `Añadido${ids.length > 1 ? `s ${ids.length} objetos` : ""}: ${names.slice(0, 5).join(", ")}${names.length > 5 ? "…" : ""}`);
          break;
        }
        case "buscar": case "find": case "search": {
          const found = findSkins(args).slice(0, 10);
          if (!found.length) { print("Sin resultados.", "err"); break; }
          print(found.map((s) => `  ${s.weapon} | ${s.name}  ·  ${tierOf(s) ?? s.rarity}`));
          break;
        }
        case "caja": case "case": case "cajas": {
          const [query, count] = countOf(args, 100);
          const found = findCases(query);
          if (!query || !found.length) { print("No encuentro esa caja. Ejemplo: caja dreams 5", "err"); break; }
          const c = found[0];
          await economy({ kind: "freeCase", caseId: c.id, count }, `+${count} apertura${count > 1 ? "s" : ""} gratis de ${caseById.get(c.id)?.name ?? c.name}.`);
          break;
        }
        case "ruleta": case "ruletas": case "spins": case "spin": {
          const words = norm(args).split(" ").filter(Boolean);
          const gold = words.some((w) => w === "dorada" || w === "gold" || w === "oro");
          const n = Math.round(Number(words.find((w) => /^x?d+$/.test(w))?.replace("x", "") ?? 1));
          if (!Number.isFinite(n) || n < 1 || n > 100) { print("Uso: ruleta 5 · ruleta dorada 2 (1 - 100)", "err"); break; }
          await economy({ kind: "spins", wheel: gold ? "gold" : "basic", count: n }, `+${n} giro${n > 1 ? "s" : ""} de la ruleta ${gold ? "dorada" : "básica"}. Gíralos en /wheel.`);
          break;
        }
        case "titulo": case "title": {
          const t = args.trim().slice(0, 32);
          if (!t) { print("Uso: titulo Jefe de SKINOVA", "err"); break; }
          adminRun({ kind: "title", title: t });
          print(`Título «${t}» creado y mostrado en tu perfil.`, "ok");
          break;
        }
        case "diario": case "daily": {
          await economy({ kind: "resetDaily" }, "Misiones, entrada diaria, recarga y rondas del arcade reiniciadas.");
          break;
        }
        case "jugadores": case "players": {
          setBusy(true);
          const { rows } = await loadPlayers(true);
          print(rows.length ? rows.slice(0, 30).map((r) => `  ${r.hidden ? "[oculto] " : ""}${r.display_name} · nivel ${r.level} · ${r.cases_opened} cajas · arcade ${r.aim_best}`) : "Todavía no hay cuentas.");
          if (rows.length > 30) print(`… y ${rows.length - 30} más (ver /admin).`);
          break;
        }
        case "ocultar": case "hide": case "mostrar": case "show": {
          const hide = cmd === "ocultar" || cmd === "hide";
          const who = norm(args);
          if (!who) { print(`Uso: ${cmd} <nombre> · ${cmd} yo`, "err"); break; }
          setBusy(true);
          const { s, rows } = await loadPlayers();
          const target = who === "yo" || who === "me" ? rows.find((r) => r.user_id === s.user.id) ?? { user_id: s.user.id, display_name: "tú" } as AdminRow : rows.find((r) => norm(r.display_name) === who) ?? rows.find((r) => norm(r.display_name).includes(who));
          if (!target) { print(`No hay ningún jugador llamado «${args}». Usa «jugadores» para ver la lista.`, "err"); break; }
          await db.adminSetHidden(s, target.user_id, hide);
          if (target.user_id === s.user.id) hiddenSelf.current = hide;
          players.current = rows.map((r) => (r.user_id === target.user_id ? { ...r, hidden: hide } : r));
          print(`${target.display_name}: ${hide ? "oculto del" : "visible en el"} ranking público.`, "ok");
          break;
        }
        default: print(`Comando desconocido: «${cmdRaw}». Escribe «ayuda».`, "err");
      }
    } catch (e) {
      print(e instanceof Error ? e.message : "Algo ha fallado.", "err");
    } finally {
      setBusy(false);
    }
  };

  if (!admin) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = input;
    if (v.trim()) history.current = [v, ...history.current.filter((h) => h !== v)].slice(0, 50);
    cursor.current = -1;
    setInput("");
    void run(v);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const h = history.current;
      cursor.current = Math.max(-1, Math.min(h.length - 1, cursor.current + (e.key === "ArrowUp" ? 1 : -1)));
      setInput(cursor.current >= 0 ? h[cursor.current] : "");
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Consola de administración" title="Consola de administración (tecla º)" className="fixed bottom-20 left-3 z-[60] grid h-11 w-11 place-items-center rounded-xl border border-[#7dff9b]/30 bg-[#0b0d12]/90 text-[#7dff9b] shadow-xl backdrop-blur transition hover:border-[#7dff9b]/60 lg:bottom-4">
        <Terminal size={19} />
      </button>
      {open && (
        <div role="dialog" aria-label="Consola de administración" className="fixed inset-x-2 bottom-2 z-[70] mx-auto flex max-h-[70vh] max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#7dff9b]/25 bg-[#07080b]/95 font-mono text-[13px] shadow-2xl backdrop-blur lg:bottom-4">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs">
            <Terminal size={14} className="text-[#7dff9b]" />
            <span className="font-bold text-[#7dff9b]">admin@skinova</span>
            <span className="text-white/35">· solo administradores · º para abrir/cerrar</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar consola" className="ml-auto rounded p-1 text-white/50 hover:text-white"><X size={15} /></button>
          </div>
          <div ref={logRef} className="min-h-[180px] flex-1 overflow-y-auto whitespace-pre-wrap px-4 py-3 leading-relaxed">
            {lines.map((l, i) => <div key={i} className={l.tone === "in" ? "text-white" : l.tone === "ok" ? "text-[#7dff9b]" : l.tone === "err" ? "text-[#ff6b6b]" : "text-white/60"}>{l.text}</div>)}
          </div>
          <form onSubmit={submit} className="flex items-center gap-2 border-t border-white/10 px-4 py-2.5">
            <span className="text-[#7dff9b]">{">"}</span>
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} disabled={busy} spellCheck={false} autoComplete="off" aria-label="Comando" placeholder="escribe un comando… (ayuda)" className="flex-1 bg-transparent text-white outline-none placeholder:text-white/25" />
          </form>
        </div>
      )}
    </>
  );
}
