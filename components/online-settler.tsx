"use client";

// Settles online battles paid from this profile even if the player never returned to the battle page:
// prize when it finished, refund when it was cancelled or the seat was lost before the start.
import { useEffect, useRef } from "react";
import { useAccount } from "@/components/account";
import { useDemo } from "@/components/demo-store";
import { onlineApi } from "@/lib/online-battles";

export function OnlineSettler() {
  const { user, session, ready } = useAccount();
  const { state, hydrated, onlineSettle } = useDemo();
  const settle = useRef(onlineSettle);
  settle.current = onlineSettle;
  const paid = Object.entries(state.online ?? {}).filter(([, r]) => r.status === "paid" && (!r.user || r.user === user?.id));
  const key = paid.map(([c]) => c).join(",");
  useEffect(() => {
    if (!ready || !hydrated || !user || !key) return;
    let off = false;
    const run = async () => {
      const s = await session();
      if (!s || off) return;
      for (const code of key.split(",")) {
        try { const v = await onlineApi.view(code, paid.find(([c]) => c === code)?.[1].key, s.accessToken); if (!off) settle.current(v, user.id); } catch { /* try again later */ }
      }
    };
    void run();
    const t = window.setInterval(run, 30_000);
    return () => { off = true; window.clearInterval(t); };
  }, [ready, hydrated, user, key, session]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
