import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#0c0f0d] px-6 text-center">
      <div>
        <p className="display text-8xl font-black text-[#a3f65c]">404</p>
        <h1 className="display mt-2 text-4xl font-black">LOST IN THE INVENTORY?</h1>
        <p className="mt-3 text-sm text-white/45">This page does not exist. Let's get you back to the cases.</p>
        <Link href="/" className="mt-7 inline-flex rounded-lg bg-[#a3f65c] px-5 py-3 text-xs font-black uppercase tracking-widest text-[#101510]">Back to home</Link>
      </div>
    </main>
  );
}
