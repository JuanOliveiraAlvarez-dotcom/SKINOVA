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
    <div className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-white/[.08] ${large ? "h-44" : "h-32"}`}>
      <div className="absolute inset-0 opacity-80" style={{ background: glow[skin.tone] }} />
      <div className="relative z-10 text-center">
        <div className="display text-5xl font-black tracking-tighter text-white/90 drop-shadow-[0_8px_20px_rgba(0,0,0,.7)]">{skin.code}</div>
        <div className="mt-1 text-[9px] font-bold uppercase tracking-[.25em] text-white/50">CS2 COLLECTION</div>
      </div>
      <span className="absolute bottom-2 right-3 text-[9px] font-bold uppercase tracking-widest text-white/50">{skin.rarity}</span>
    </div>
  );
}
