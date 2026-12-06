import { T } from "@/components/i18n";
export default function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <p className="display animate-pulse text-3xl font-black tracking-widest text-white/60"><T>{"SKINOVA"}</T></p>
    </div>
  );
}
