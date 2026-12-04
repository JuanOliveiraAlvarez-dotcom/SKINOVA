import type { Skin } from "@/types/catalog";

export function SkinArt({ skin, large = false }: { skin: Skin; large?: boolean }) {
  const glow: Record<Skin["tone"], string> = {
    gold: "radial-gradient(circle at 50% 40%,#a8792b66,transparent 65%)",
    red: "radial-gradient(circle at 50% 40%,#b52e3e66,transparent 65%)",
    violet: "radial-gradient(circle at 50% 40%,#8454c766,transparent 65%)",
    blue: "radial-gradient(circle at 50% 40%,#397cc766,transparent 65%)",
    orange: "radial-gradient(circle at 50% 40%,#c46c3266,transparent 65%)",
    lime: "radial-gradient(circle at 50% 40%,#8bcf4d66,transparent 65%)"
  };

  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-xl border ${skin.goldTier ? "border-[#f6d477]/70 bg-[#5b4318]/35 shadow-[inset_0_0_28px_rgba(246,212,119,.14),0_0_22px_rgba(246,212,119,.12)]" : "border-white/[.08]"} ${large ? "h-44" : "h-32"}`}>
      <div className="absolute inset-0 opacity-80" style={{ background: glow[skin.tone] }} />
      {skin.goldTier && <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_20%,rgba(255,230,160,.2)_48%,transparent_72%)]" />}
      {skin.goldTier && <span className="absolute left-2 top-2 rounded-full border border-[#f6d477]/50 bg-[#3a2a0d]/80 px-2 py-1 text-[8px] font-black uppercase tracking-[.18em] text-[#ffe7a3]">★ Rare Gold Drop</span>}
      <div className="relative z-10 text-center">
        <div className="display text-5xl font-black tracking-tighter text-white/90 drop-shadow-[0_8px_20px_rgba(0,0,0,.7)]">{skin.code}</div>
        <div className="mt-1 text-[9px] font-bold uppercase tracking-[.25em] text-white/50">{skin.goldTier ? "CS2 GOLD RARE DROP" : "CS2 COLLECTION"}</div>
      </div>
      <span className="absolute bottom-2 right-3 text-[9px] font-bold uppercase tracking-widest text-white/50">{skin.rarity}</span>
    </div>
  );
}
