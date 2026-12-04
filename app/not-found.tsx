import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-center">
      <div>
        <p className="display text-7xl font-black text-[#a3f65c]">404</p>
        <h1 className="display mt-2 text-3xl font-black">LOST IN THE INVENTORY?</h1>
        <p className="mt-3 text-sm text-white/50">This page does not exist.</p>
        <Link href="/" className="mt-6 inline-flex rounded-lg bg-[#a3f65c] px-5 py-3 text-sm font-bold text-[#101510]">Back to cases</Link>
      </div>
    </div>
  );
}
