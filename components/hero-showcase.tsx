"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Usd, rarityColor } from "@/components/price";
import { cases } from "@/lib/data/catalog";
import { events } from "@/lib/data/events";
import { caseTopItems, formatMoney } from "@/lib/economy";
import { useT } from "@/components/i18n";

const SLIDE_MS = 7000;
const ids = ["gold-rush", "fang-protocol", "knife-dreams", "riptide-raid", "sidearm-showdown"];
const slides = ids.map((id) => cases.find((c) => c.id === id)).filter((c): c is (typeof cases)[number] => !!c);

/** Rotating spotlight of featured cases with their most valuable drop. */
export function HeroShowcase() {
  const tx = useT();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % slides.length), SLIDE_MS);
    return () => window.clearInterval(t);
  }, [paused]);
  const item = slides[i];
  const event = events.find((e) => e.id === item.eventId);
  const [best, ...more] = caseTopItems(item, 4);
  const color = rarityColor(best);

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-white/[.08] bg-[#0f1913]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={tx("Featured cases")}
    >
      <div className="absolute inset-0 transition-[background] duration-700" style={{ background: `radial-gradient(600px 320px at 78% 50%, ${color}38, transparent 70%), radial-gradient(500px 300px at 10% 100%, ${event?.accent ?? "#e8ad3e"}1c, transparent 70%)` }} />
      <div key={item.id} className="relative grid items-center gap-4 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:p-8">
        <div className="hero-in">
          <div className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: event?.accent ?? "#e8ad3e" }}>{event ? `${event.name}` : tx("Featured case")}</div>
          <h1 className="display mt-1 text-5xl font-black leading-[.9] md:text-7xl">{item.name}</h1>
          <p className="mt-3 max-w-md text-sm text-white/60">{tx(item.description)}</p>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-xs text-white/45">{tx("Top drop")}</span>
            <span className="truncate text-sm font-semibold" style={{ color }}>{best.weapon} | {best.name}</span>
            <Usd skinId={best.id} className="rounded-md bg-white/[.06] px-2 py-0.5 text-sm font-bold" />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/case/${item.id}`} className="rounded-xl bg-[#e8ad3e] px-6 py-3 font-black text-[#1a1306] shadow-[0_0_30px_rgba(232,173,62,.3)] transition hover:bg-[#f2c264]">{tx("Open · ")}{formatMoney(item.coinCost)}</Link>
            <Link href={`/case/${item.id}#contents-title`} className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-white/80 transition hover:border-white/35">{tx("View contents")}</Link>
          </div>
          <div className="mt-5 hidden gap-2 sm:flex">
            {more.map((s) => (
              <div key={s.id} className="w-24 rounded-lg border border-white/[.07] bg-black/30 p-1" style={{ boxShadow: `inset 0 -2px 0 ${rarityColor(s)}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local render */}
                <img src={s.image} alt={`${s.weapon} | ${s.name}`} className="h-12 w-full object-contain" />
              </div>
            ))}
          </div>
        </div>
        <div className="relative hidden h-72 md:block">
          {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
          <img src={item.image} alt="" className="hero-in absolute left-0 top-1/2 h-44 w-auto -translate-y-1/2 rounded-xl object-contain opacity-90 drop-shadow-[0_20px_30px_rgba(0,0,0,.6)]" style={{ animationDelay: ".1s" }} />
          {/* eslint-disable-next-line @next/next/no-img-element -- local item render */}
          <img src={best.image} alt={`${best.weapon} | ${best.name}`} className="float-y absolute right-0 top-1/2 h-64 w-auto max-w-[75%] -translate-y-1/2 object-contain" style={{ filter: `drop-shadow(0 0 40px ${color}66) drop-shadow(0 20px 25px rgba(0,0,0,.6))` }} />
        </div>
      </div>
      <div className="relative flex items-center gap-2 px-5 pb-4 md:px-8">
        {slides.map((s, n) => (
          <button key={s.id} type="button" onClick={() => setI(n)} aria-label={tx("Show {0}", [s.name])} aria-current={n === i} className={`h-1.5 rounded-full transition-all ${n === i ? "w-8 bg-[#e8ad3e]" : "w-3 bg-white/20 hover:bg-white/40"}`} />
        ))}
        <div className="ml-auto flex gap-1">
          <button type="button" aria-label={tx("Previous case")} onClick={() => setI((i - 1 + slides.length) % slides.length)} className="rounded-lg border border-white/10 p-1.5 text-white/60 hover:border-white/30 hover:text-white"><ChevronLeft size={16} /></button>
          <button type="button" aria-label={tx("Next case")} onClick={() => setI((i + 1) % slides.length)} className="rounded-lg border border-white/10 p-1.5 text-white/60 hover:border-white/30 hover:text-white"><ChevronRight size={16} /></button>
        </div>
      </div>
    </section>
  );
}
