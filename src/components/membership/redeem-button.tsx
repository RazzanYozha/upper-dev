"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Requests a redemption; the server validates balance, rules and reward status. */
export function RedeemButton({ rewardId, disabled, reason }: { rewardId: string; disabled: boolean; reason?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function redeem() {
    setPending(true);
    setMessage(null);
    const res = await fetch("/api/rewards/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reward_id: rewardId }),
    }).catch(() => null);
    const json = await res?.json().catch(() => null);
    setPending(false);
    setConfirming(false);
    if (!res?.ok || !json?.ok) {
      setMessage({ ok: false, text: json?.error?.message ?? "Could not redeem this reward." });
      return;
    }
    setMessage({ ok: true, text: "Redeemed! Show this at your next visit — the barbershop will fulfil it." });
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {confirming ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={redeem} loading={pending} className="flex-1">
            Confirm
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" className="w-full" disabled={disabled} onClick={() => setConfirming(true)}>
          Redeem
        </Button>
      )}
      {disabled && reason && <p className="text-xs text-muted">{reason}</p>}
      {message && (
        <p role="status" className={message.ok ? "text-xs text-green" : "text-xs text-danger"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
