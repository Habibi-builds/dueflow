// The Invoices page, worked out from the deal list: one row per invoiced or paid deal, plus totals.

import { daysBetween } from "./dates";
import { amountPaid, plural, type Stat } from "./deals";
import { buildInvoice } from "./invoice";
import type { Deal } from "./sample-deals";

export type InvoiceRow = {
  id: string;
  number: string;
  brand: string;
  /** Balance still owed, or what was paid for a paid invoice. */
  amount: number | null;
  issuedOn: string;
  dueOn: string;
  status: "paid" | "due" | "late";
  daysLate: number;
  paidOn: string | null;
};

export function invoiceRows(deals: Deal[], today: string): InvoiceRow[] {
  const rows = deals
    .filter((d) => d.status === "invoiced" || d.status === "paid")
    .map((d): InvoiceRow => {
      const inv = buildInvoice(d, d.invoicedOn ?? today, today);
      const paid = d.status === "paid" || inv.status === "Paid";
      const late = paid || !inv.balance ? 0 : Math.max(0, daysBetween(inv.dueOn, today));
      return {
        id: d.id,
        number: inv.number,
        brand: d.brand,
        amount: paid ? amountPaid(d) || d.fee : inv.balance,
        issuedOn: inv.issuedOn,
        dueOn: inv.dueOn,
        status: paid ? "paid" : late > 0 ? "late" : "due",
        daysLate: late,
        paidOn: paid && d.payments.length ? d.payments[d.payments.length - 1].on : null,
      };
    });
  // Late first (most late on top), then due (soonest first), then paid (newest first).
  const rank = { late: 0, due: 1, paid: 2 } as const;
  return rows.sort(
    (a, b) =>
      rank[a.status] - rank[b.status] ||
      (a.status === "late" ? b.daysLate - a.daysLate : a.status === "due" ? a.dueOn.localeCompare(b.dueOn) : b.issuedOn.localeCompare(a.issuedOn))
  );
}

export function invoiceTotals(rows: InvoiceRow[]): Stat[] {
  const sum = (list: InvoiceRow[]) => list.reduce((s, r) => s + (r.amount ?? 0), 0);
  const open = rows.filter((r) => r.status !== "paid");
  const late = rows.filter((r) => r.status === "late");
  const paid = rows.filter((r) => r.status === "paid");
  return [
    { label: "Outstanding", amount: sum(open), note: open.length ? `Across ${plural(open.length, "invoice")}` : "Nothing owed", tone: "default" },
    {
      label: "Overdue",
      amount: sum(late),
      note: late.length ? `${plural(late.length, "invoice")} late` : "Nothing late",
      tone: late.length ? "red" : "default",
    },
    { label: "Paid", amount: sum(paid), note: paid.length ? `${plural(paid.length, "invoice")} paid` : "None paid yet", tone: paid.length ? "green" : "default" },
  ];
}
