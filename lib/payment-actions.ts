import { buildInvoice } from "./invoice";
import { loadUserDeals, saveUserDeal } from "./store";
import type { Deal } from "./sample-deals";

/** Settle the full deal, re-reading storage so repeat clicks never duplicate receipts. */
export function markDealPaid(deal: Deal, today: string): Deal | null {
  const latest = loadUserDeals().find(d => d.id === deal.id) ?? deal;
  if (latest.status === "paid") return latest;
  if (latest.fee === null) return null;
  const invoice = buildInvoice(latest, latest.invoicedOn || today);
  const remaining = Math.max(0, latest.fee - invoice.paid);
  const updated: Deal = {
    ...latest, status: "paid", invoicedOn: latest.invoicedOn || invoice.issuedOn,
    paymentDueOn: invoice.dueOn,
    payments: remaining > 0 ? [...latest.payments, { amount: remaining, on: today }] : latest.payments,
  };
  return saveUserDeal(updated) ? updated : null;
}
