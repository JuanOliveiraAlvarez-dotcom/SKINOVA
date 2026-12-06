import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpCircle } from "lucide-react";
import { PriceNote, Usd } from "@/components/price";
import { SkinArt, ItemThumb } from "@/components/skin-art";
import { rarityHex } from "@/lib/rarity";
import { cases, skins } from "@/lib/data/catalog";
import { weaponCategory } from "@/lib/data/categories";
import { skinCollections } from "@/lib/data/weapon-items";
import { highendCollections } from "@/lib/data/highend-items";
import { wearName, wearOdds } from "@/lib/wear";
import { formatMoney, itemValue } from "@/lib/economy";
import { cachedPools, formatChance, itemChance } from "@/lib/odds";
import { T } from "@/components/i18n";

export function generateStaticParams() {
  return skins.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skin = skins.find((s) => s.id === id);
  return { title: skin ? `${skin.weapon} | ${skin.name} — SKINOVA` : "Item not found — SKINOVA" };
}

export default async function SkinPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skin = skins.find((s) => s.id === id);
  if (!skin) notFound();
  const color = skin.goldTier ? "#f6d477" : rarityHex(skin.rarity);
  const wears = wearOdds(skin.id);
  const foundIn = cases.flatMap((c) => {
    const pool = cachedPools(c).find((p) => !p.fromCatalogue && p.items.some((s) => s.id === skin.id));
    return pool ? [{ c, chance: itemChance(pool, skin) }] : [];
  }).sort((a, b) => b.chance - a.chance);
  const similar = skins.filter((s) => s.id !== skin.id && (s.weapon === skin.weapon || (s.goldTier && skin.goldTier && weaponCategory(s.weapon) === weaponCategory(skin.weapon)))).sort((a, b) => Math.abs(itemValue(a.id) - itemValue(skin.id)) - Math.abs(itemValue(b.id) - itemValue(skin.id))).slice(0, 6);

  return (
    <div className="space-y-6">
      <Link href="/collection#catalogue" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} /><T>{" All items"}</T></Link>
      <section className="panel grid gap-6 p-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:p-8" style={{ background: `radial-gradient(600px 300px at 30% 50%, ${color}22, transparent 70%), #151720` }}>
        <SkinArt skin={skin} large />
        <div>
          <div className="text-sm font-bold uppercase tracking-[.18em]" style={{ color }}>{skin.goldTier ? "★ Knife / Gloves" : skin.rarity}</div>
          <h1 className="display mt-1 text-5xl font-black leading-[.95]">{skin.name}</h1>
          <p className="text-white/60">{skin.weapon} · {weaponCategory(skin.weapon)}</p>
          {(skinCollections[skin.id] ?? highendCollections[skin.id]) && <p className="mt-1 text-sm text-white/50">{skinCollections[skin.id] ?? highendCollections[skin.id]}</p>}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/30 p-3"><div className="text-xs text-white/45"><T>{"Average drop value"}</T></div><div className="text-3xl font-black"><Usd skinId={skin.id} /></div></div>
            <div className="rounded-xl bg-black/30 p-3"><div className="text-xs text-white/45"><T>{"Sells in SKINOVA for"}</T></div><div className="text-3xl font-black tabular-nums">{formatMoney(itemValue(skin.id))}</div><div className="text-[10px] text-white/40"><T>{"average · depends on the wear"}</T></div></div>
          </div>
          {wears.length > 0 && (
            <div className="mt-4 overflow-hidden rounded-xl border border-white/[.07]">
              <table className="w-full text-sm">
                <caption className="sr-only"><T>{"Price and drop chance of each wear"}</T></caption>
                <thead className="bg-white/[.03] text-[10px] uppercase tracking-wider text-white/45"><tr><th className="px-3 py-2 text-left font-bold"><T>{"Wear"}</T></th><th className="px-3 py-2 text-left font-bold"><T>{"Float"}</T></th><th className="px-3 py-2 text-right font-bold"><T>{"Chance per drop"}</T></th><th className="px-3 py-2 text-right font-bold"><T>{"Reference"}</T></th></tr></thead>
                <tbody>
                  {wears.map((w) => (
                    <tr key={w.wear} className="border-t border-white/[.05]">
                      <td className="px-3 py-1.5 font-semibold">{wearName[w.wear]} <span className="text-white/40">{w.wear}</span></td>
                      <td className="px-3 py-1.5 tabular-nums text-white/55">{w.lo.toFixed(2)}–{w.hi.toFixed(2)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-white/70">{w.chance < 1 ? w.chance.toFixed(2) : w.chance.toFixed(1)}%</td>
                      <td className="px-3 py-1.5 text-right font-bold tabular-nums"><Usd skinId={skin.id} wear={w.wear} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-white/[.05] px-3 py-2 text-[11px] text-white/45"><T>{"Each drop gets a float inside this skin's range. The better the wear, the rarer it is (base weights FN 3 · MW 9 · FT 20 · WW 28 · BS 40), counting only the wears this skin exists in. A probability is not a guarantee."}</T></p>
            </div>
          )}
          <Link href="/upgrade" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold hover:border-white/35"><ArrowUpCircle size={16} className="text-[#ffa31a]" /><T>{" Aim for it in the upgrader"}</T></Link>
          <PriceNote className="mt-4" />
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-bold"><T>{"Drops from"}</T></h2>
        <p className="mb-3 text-xs text-white/45"><T>{"Chance per opening. A probability is not a guarantee: every opening is independent."}</T></p>
        {foundIn.length === 0 ? <p className="text-sm text-white/50"><T>{"Not in a specific case — it can come from catalogue fallbacks, trade-ups, battles or the upgrader."}</T></p> : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {foundIn.map(({ c, chance }) => (
              <Link key={c.id} href={`/case/${c.id}`} className="panel flex items-center gap-3 p-2.5 transition hover:border-white/20">
                {/* eslint-disable-next-line @next/next/no-img-element -- local case art */}
                <img src={c.image} alt="" className="h-12 w-16 object-contain" />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{c.name}</div><div className="text-xs text-white/45">{formatMoney(c.coinCost)}<T>{" per case"}</T></div></div>
                <span className="text-sm font-bold tabular-nums">{formatChance(chance)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {similar.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold"><T>{"Similar items"}</T></h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {similar.map((s) => (
              <Link key={s.id} href={`/skin/${s.id}`} className="panel flex items-center gap-2 p-2 transition hover:border-white/20">
                <ItemThumb skin={s} />
                <div className="min-w-0 text-sm"><div className="truncate font-semibold">{s.name}</div><Usd skinId={s.id} className="text-xs text-white/60" /></div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
