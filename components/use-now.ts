"use client";

import { useEffect, useState } from "react";
import { eventRotation } from "@/lib/progression";

/** Current time, available only after mount (avoids server/client mismatches), refreshed every `everyMs`. */
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(t);
  }, [everyMs]);
  return now;
}

/** Events live this week (XP ×2), or an empty list before mount. */
export function useRotation() {
  const now = useNow(60_000);
  return now === null ? { live: [] as string[], endsAt: null as Date | null } : eventRotation(new Date(now));
}
