export default function Loading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#0c0f0d]">
      <div className="text-center">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-[#a3f65c]/30 bg-[#a3f65c]/10 text-2xl font-black text-[#a3f65c] shadow-[0_0_45px_rgba(163,246,92,.12)]">S</div>
        <p className="display animate-pulse text-3xl font-black tracking-widest">SKINOVA</p>
        <p className="mt-2 text-[10px] font-bold uppercase tracking-[.25em] text-white/35">Loading your collection</p>
      </div>
    </main>
  );
}
