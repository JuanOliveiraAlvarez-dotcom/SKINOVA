import Link from "next/link";
import { T } from "@/components/i18n";

export default function NotFound() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-center">
      <div>
        <p className="display text-7xl font-black text-[#e8ad3e]">404</p>
        <h1 className="display mt-2 text-3xl font-black"><T>{"LOST IN THE INVENTORY?"}</T></h1>
        <p className="mt-3 text-sm text-white/50"><T>{"This page does not exist."}</T></p>
        <Link href="/" className="mt-6 inline-flex rounded-lg bg-[#e8ad3e] px-5 py-3 text-sm font-bold text-[#1a1306]"><T>{"Back to cases"}</T></Link>
      </div>
    </div>
  );
}
