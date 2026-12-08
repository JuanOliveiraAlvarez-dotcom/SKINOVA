// Jungle ambience for the whole site: canopy light, palm fronds and broad leaves at the edges, hanging vines,
// fireflies and low mist. The plant art is original, drawn in code by scripts/jungle-art.cjs into public/jungle
// (cached once by the browser). Everything sits behind the content, ignores the pointer and stops moving for
// people who prefer reduced motion.

/** Small deterministic random generator, so the server and the browser place the same fireflies. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FIREFLIES = (() => {
  const r = rng(77);
  return Array.from({ length: 22 }, () => ({ left: r() * 100, top: 20 + r() * 75, size: 2 + r() * 3, dur: 7 + r() * 9, delay: -r() * 16, dx: (r() - 0.5) * 80, dy: -20 - r() * 60 }));
})();

/* eslint-disable @next/next/no-img-element -- static decorative art */
export function JungleBackdrop() {
  return (
    <div className="jungle-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* canopy light */}
      <div className="absolute inset-0 bg-[radial-gradient(1100px_600px_at_20%_-10%,rgba(126,190,92,.16),transparent_60%),radial-gradient(900px_520px_at_90%_5%,rgba(232,173,62,.09),transparent_60%),radial-gradient(1200px_700px_at_50%_120%,rgba(16,64,34,.55),transparent_70%)]" />
      <div className="jungle-rays absolute -top-40 left-[8%] h-[140vh] w-[60vw]" />
      <div className="jungle-rays jungle-rays-2 absolute -top-40 right-[2%] h-[140vh] w-[45vw]" />

      {/* plants at the edges */}
      <img src="/jungle/left.svg" alt="" className="jungle-plant absolute -left-24 bottom-[-6vh] h-[78vh] w-auto max-w-none" />
      <img src="/jungle/right.svg" alt="" className="jungle-plant absolute -right-24 bottom-[-4vh] h-[72vh] w-auto max-w-none" />
      <img src="/jungle/top-left.svg" alt="" className="jungle-plant absolute -left-10 -top-16 h-[34vh] w-auto max-w-none opacity-80" />
      <img src="/jungle/top-right.svg" alt="" className="jungle-plant absolute -right-10 -top-16 h-[30vh] w-auto max-w-none opacity-80" />
      <img src="/jungle/vines-left.svg" alt="" className="jungle-plant absolute left-0 top-0 h-[46vh] w-auto max-w-none" />
      <img src="/jungle/vines-right.svg" alt="" className="jungle-plant absolute right-0 top-0 h-[42vh] w-auto max-w-none" />

      {/* fireflies */}
      {FIREFLIES.map((f, i) => (
        <span key={i} className="jungle-firefly absolute rounded-full" style={{ left: `${f.left}%`, top: `${f.top}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s, ${f.dur / 3}s`, animationDelay: `${f.delay}s, ${f.delay}s`, ["--dx" as string]: `${f.dx}px`, ["--dy" as string]: `${f.dy}px` }} />
      ))}

      {/* mist */}
      <div className="jungle-mist absolute bottom-0 left-[-20%] h-[28vh] w-[140%]" />
    </div>
  );
}

/** The SKINOVA cobra (the site's own logo). */
export function CobraMark({ className = "h-10 w-10" }: { className?: string }) {
  return <img src="/brand/cobra.png" alt="" width={160} height={160} className={`object-contain ${className}`} />;
}
