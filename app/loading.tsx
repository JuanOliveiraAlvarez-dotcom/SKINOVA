import { T } from "@/components/i18n";
import { CobraMark } from "@/components/jungle";
export default function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <div className="flex flex-col items-center gap-3">
        <CobraMark className="cobra-breathe h-24 w-24 drop-shadow-[0_10px_24px_rgba(232,173,62,.35)]" />
        <p className="wordmark animate-pulse text-lg"><T>{"SKINOVA"}</T></p>
      </div>
    </div>
  );
}
