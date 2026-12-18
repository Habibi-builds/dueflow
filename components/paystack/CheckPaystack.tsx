"use client";

import { shownMessage } from "@/lib/api-error";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { confirmedLine, confirmPaystack, usePaystackEnabled } from "@/lib/paystack-client";
import type { Deal } from "@/lib/sample-deals";
import Spinner from "../Spinner";

/**
 * "Check Paystack" on an invoiced deal that has a Paystack link: verifies and, if Paystack
 * confirms the full balance, marks it paid (same function as Mark as paid). Hidden without a key.
 */
export function CheckPaystack({ deal, today, onPaid, className = "" }: { deal: Deal; today: string; onPaid: (deal: Deal) => void; className?: string }) {
  const enabled = usePaystackEnabled();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  if (!enabled || deal.status !== "invoiced" || !deal.paystack?.reference) return null;

  async function check() {
    setBusy(true);
    setNote("");
    try {
      const { updated, note } = await confirmPaystack(deal, today);
      if (updated) onPaid(updated);
      else setNote(note);
    } catch (err) {
      setNote(shownMessage(err, "Couldn't check with Paystack. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <button type="button" onClick={check} disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app disabled:opacity-60">
        {busy && <Spinner />}
        {busy ? "Checking Paystack…" : "Check Paystack"}
      </button>
      <p role="status" className="mt-1 text-[13px] text-ink-secondary">{note}</p>
    </div>
  );
}

/** "Confirmed by Paystack, 18 Dec, card" with the green tick, on paid deals Paystack confirmed. */
export function PaystackConfirmed({ deal, className = "" }: { deal: Deal; className?: string }) {
  if (deal.status !== "paid" || !deal.paystack?.confirmedAt) return null;
  return (
    <p className={`flex items-center gap-1.5 text-[13px] font-semibold text-primary ${className}`}>
      <CircleCheck size={16} strokeWidth={2} aria-hidden="true" />
      {confirmedLine(deal.paystack)}
    </p>
  );
}
