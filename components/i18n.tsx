"use client";

// Interface language (Spanish by default, English available). Texts are written in English in the code and
// looked up in the Spanish dictionary; anything without an entry (item, weapon and case names…) stays as is.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { es, esPatterns } from "@/lib/i18n-es";

export type Lang = "es" | "en";
export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: "es", label: "Español", short: "ES" },
  { id: "en", label: "English", short: "EN" }
];
const STORAGE_KEY = "skinova-lang";

const fill = (s: string, vars?: unknown[]) => (vars ? s.replace(/\{(\d+)\}/g, (m, i) => (vars[+i] === undefined ? m : String(vars[+i]))) : s);

/** Translates one text; outer spaces are kept so JSX fragments still join correctly. */
export function translate<T>(lang: Lang, s: T, vars?: unknown[]): T {
  if (typeof s !== "string") return s;
  if (lang === "en") return fill(s, vars) as T;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  const core = m[2];
  let hit = es[core];
  if (hit === undefined && !vars) {
    // run-time messages (toasts, balance history, errors)
    for (const [re, fn] of esPatterns) {
      const r = re.exec(core);
      if (r) { hit = fn(r, (x) => es[x] ?? x); break; }
    }
  }
  return (hit === undefined ? fill(s, vars) : m[1] + fill(hit, vars) + m[3]) as T;
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void };
const LangContext = createContext<Ctx>({ lang: "es", setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  // Starts in Spanish (what the static HTML is rendered in), then switches to the saved choice.
  const [lang, setLangState] = useState<Lang>("es");
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "es") setLangState(saved);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { window.localStorage.setItem(STORAGE_KEY, l); } catch { /* private mode: the choice lasts this visit */ }
  }, []);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** `tx("Open for {0}", [price])` → the text in the current language. */
export function useT() {
  const { lang } = useContext(LangContext);
  return useCallback(<T,>(s: T, vars?: unknown[]): T => translate(lang, s, vars), [lang]);
}

/** Translated text for server components: <T>Some text</T>. */
export function T({ children, v }: { children: string; v?: unknown[] }) {
  const tx = useT();
  return <>{tx(children, v)}</>;
}

/** ES / EN switch for the top bar. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`flex h-10 items-center rounded-lg border border-white/10 bg-[#151720] p-0.5 ${className}`} role="group" aria-label={lang === "es" ? "Idioma" : "Language"}>
      {LANGS.map((l) => (
        <button key={l.id} type="button" onClick={() => setLang(l.id)} aria-pressed={lang === l.id} title={l.label} className={`h-full rounded-md px-2 text-[11px] font-black tracking-wider transition ${lang === l.id ? "bg-white/[.1] text-white" : "text-white/40 hover:text-white"}`}>
          {l.short}
        </button>
      ))}
    </div>
  );
}
