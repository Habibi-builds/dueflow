import { buildInvoice } from "./invoice";
import { loadUserDeals, markMoved, upsertDeal } from "./store";
import type { Deal } from "./sample-deals";

/**
 * Settle the full deal, re-reading storage so repeat clicks never duplicate receipts.
 * The deal keeps its place, and the board animates its card to Paid.
 * extra: fields to save with it, e.g. the Paystack confirmation.
 */
export function markDealPaid(deal: Deal, today: string, extra: Partial<Deal> = {}): Deal | null {
  const latest = loadUserDeals().find(d => d.id === deal.id) ?? deal;
  if (latest.status === "paid") return latest;
  if (latest.fee === null) return null;
  const invoice = buildInvoice(latest, latest.invoicedOn || today);
  const remaining = Math.max(0, latest.fee - invoice.paid);
  const updated: Deal = {
    ...latest, status: "paid", invoicedOn: latest.invoicedOn || invoice.issuedOn,
    paymentDueOn: invoice.dueOn,
    payments: remaining > 0 ? [...latest.payments, { amount: remaining, on: today }] : latest.payments,
    ...extra,
  };
  if (!upsertDeal(updated)) return null;
  markMoved(updated.id, latest.status);
  return updated;
}
