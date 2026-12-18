"use client";

import { shownMessage } from "@/lib/api-error";
import { CircleCheck, Copy, CreditCard } from "lucide-react";
import { useState } from "react";
import { buildInvoice } from "@/lib/invoice";
import { confirmedLine, getPaystackLink, usePaystackEnabled } from "@/lib/paystack-client";
import type { Deal } from "@/lib/sample-deals";
import Spinner from "../Spinner";

const SECONDARY =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app disabled:opacity-50";

/**
 * On the invoice: "Pay with Paystack (test)" opens Paystack's checkout, and the same link is shown
 * so it can be copied and sent to the brand. Hidden when Paystack isn't set up.
 */
export default function PaystackPay({ deal, today, onChange }: { deal: Deal; today: string; onChange: (deal: Deal) => void }) {
  const enabled = usePaystackEnabled();
  const [busy, setBusy] = useState<"pay" | "link" | null>(null);
  const [note, setNote] = useState("");

  if (deal.status === "paid" && deal.paystack?.confirmedAt) {
    return (
      <p className="mt-3 flex items-center gap-2 text-[14px] font-semibold text-primary">
        <CircleCheck size={18} strokeWidth={2} aria-hidden="true" />
        {confirmedLine(deal.paystack)}
      </p>
    );
  }
  const balance = buildInvoice(deal, deal.invoicedOn).balance;
  if (!enabled || deal.status !== "invoiced" || balance === null || balance <= 0) return null;
  const link = deal.paystack && !deal.paystack.confirmedAt && deal.paystack.amount === balance ? deal.paystack.url : null;

  async function run(kind: "pay" | "link") {
    setBusy(kind);
    setNote("");
    try {
      const updated = await getPaystackLink(deal, today);
      onChange(updated);
      if (kind === "pay" && updated.paystack) window.location.assign(updated.paystack.url);
      else setNote("Payment link ready. Copy it and send it to the brand.");
    } catch (err) {
      setNote(shownMessage(err, "Couldn't create the Paystack link. Try again."));
    } finally {
      if (kind === "link") setBusy(null);
      else setTimeout(() => setBusy(null), 4000);
    }
  }
  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setNote("Payment link copied.");
    } catch {
      setNote("Copy did not work. Select the link and copy it.");
    }
  }

  return (
    <section aria-label="Pay with Paystack" className="mt-4 rounded-tile border border-hairline bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => run("pay")} disabled={busy !== null} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover disabled:opacity-60">
          {busy === "pay" ? <Spinner /> : <CreditCard size={16} strokeWidth={2} aria-hidden="true" />}
          {busy === "pay" ? "Opening Paystack…" : "Pay with Paystack (test)"}
        </button>
        {!link && (
          <button type="button" onClick={() => run("link")} disabled={busy !== null} className={SECONDARY}>
            {busy === "link" && <Spinner />}
            {busy === "link" ? "Making link…" : "Get payment link"}
          </button>
        )}
      </div>
      {link && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor={`paystack-link-${deal.id}`} className="sr-only">Paystack payment link</label>
          <input id={`paystack-link-${deal.id}`} readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="h-11 min-w-0 flex-1 rounded-xl border border-card-border bg-app px-3 text-[13px] text-ink-secondary" />
          <button type="button" onClick={copy} className={SECONDARY}>
            <Copy size={16} strokeWidth={2} aria-hidden="true" />
            Copy link
          </button>
        </div>
      )}
      <p className="mt-2 text-[13px] text-ink-secondary">Test mode. No real money moves. Pay with a Paystack test card.</p>
      <p role="status" className="mt-1 text-[13px] text-ink-secondary">{note}</p>
    </section>
  );
}
