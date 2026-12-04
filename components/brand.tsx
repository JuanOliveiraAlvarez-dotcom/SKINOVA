export function Brand() {
  return (
    <a href="/" className="flex items-center gap-2.5" aria-label="Skinova home">
      <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#a3f65c]/40 bg-[#a3f65c]/10 text-[#a3f65c] shadow-[0_0_24px_rgba(163,246,92,.12)]">
        <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none" aria-hidden="true">
          <path d="M28.7 8.5H16.2c-4.1 0-6.7 2.2-6.7 5.7 0 3.2 2.3 4.7 6.1 5.6l8.4 2c2.4.6 3.7 1.4 3.7 3.2 0 2-1.6 3.1-4.1 3.1H10.2" stroke="currentColor" strokeWidth="4" strokeLinecap="square"/>
          <path d="m27.5 8.5 3.2 3.2-3.2 3.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
      <span className="display text-[27px] font-extrabold tracking-[.04em]">SKINOVA<span className="text-[#a3f65c]">.</span></span>
    </a>
  );
}
