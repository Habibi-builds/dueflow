// Everything shown on the Deals page is worked out here from the deal list.

import { addDays, daysBetween, formatDay } from "./dates";
import { formatNaira } from "./format";
import type { Deal, DealStatus } from "./sample-deals";

export const STATUS_ORDER: DealStatus[] = ["new_offer", "active", "invoiced", "paid"];

export const STATUS_LABEL: Record<DealStatus, string> = {
  new_offer: "New offer",
  active: "Active",
  invoiced: "Invoiced",
  paid: "Paid",
};

export function amountPaid(deal: Deal): number {
  return deal.payments.reduce((sum, p) => sum + p.amount, 0);
}

export function balance(deal: Deal): number {
  return (deal.fee ?? 0) - amountPaid(deal);
}

/** Days past the payment due date, or 0 if not overdue. */
export function daysLate(deal: Deal, today: string): number {
  if (deal.status !== "invoiced" || !deal.paymentDueOn || balance(deal) <= 0) return 0;
  return Math.max(0, daysBetween(deal.paymentDueOn, today));
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export function deliverablesLine(deal: Deal): string {
  return deal.deliverables.map((d) => d.task).join(", ");
}

export type Stat = { label: string; amount: number; note: string; tone: "default" | "red" | "green" };

export function getStats(deals: Deal[], today: string): Stat[] {
  const owing = deals.filter((d) => (d.status === "active" || d.status === "invoiced") && balance(d) > 0);
  const overdue = deals.filter((d) => daysLate(d, today) > 0);
  const month = today.slice(0, 7);
  const paymentsThisMonth = deals.flatMap((d) => d.payments).filter((p) => p.on.slice(0, 7) === month);

  const overdueNote =
    overdue.length === 0
      ? "Nothing late"
      : overdue.length === 1
        ? `${overdue[0].brand}, ${plural(daysLate(overdue[0], today), "day")} late`
        : `${overdue.length} brands late`;

  return [
    {
      label: "Owed to you",
      amount: owing.reduce((s, d) => s + balance(d), 0),
      note: `Across ${plural(owing.length, "deal")}`,
      tone: "default",
    },
    {
      label: "Overdue",
      amount: overdue.reduce((s, d) => s + balance(d), 0),
      note: overdueNote,
      tone: overdue.length ? "red" : "default",
    },
    {
      label: "Paid this month",
      amount: paymentsThisMonth.reduce((s, p) => s + p.amount, 0),
      note: plural(paymentsThisMonth.length, "payment"),
      tone: "green",
    },
  ];
}

export type AttentionItem = {
  id: string;
  tone: "red" | "amber";
  title: string;
  detail: string;
  action: string;
  href: string;
};

export function getAttentionItems(deals: Deal[], today: string): AttentionItem[] {
  const late: AttentionItem[] = deals
    .filter((d) => daysLate(d, today) > 0)
    .sort((a, b) => daysLate(b, today) - daysLate(a, today))
    .map((d) => ({
      id: d.id + "-late",
      tone: "red",
      title: `${d.brand} owes you ${formatNaira(balance(d))}`,
      detail: `${plural(daysLate(d, today), "day")} late. Reminder ready.`,
      action: "Review",
      href: `/deals/${d.id}`,
    }));

  const unclear: AttentionItem[] = deals
    .filter((d) => d.status === "new_offer" && d.unclearTerms.length > 0)
    .map((d) => ({
      id: d.id + "-terms",
      tone: "amber",
      title: `New offer from ${d.brand}, ${d.fee === null ? "no fee yet" : formatNaira(d.fee)}`,
      detail: `${plural(d.unclearTerms.length, "term")} worth clarifying`,
      action: "Check terms",
      href: `/deals/${d.id}`,
    }));

  return [...late, ...unclear];
}

export type DueItem = { key: string; day: string; task: string; brand: string };

/** Unfinished deliverables on active deals, due today or in the next 6 days. */
export function getDueThisWeek(deals: Deal[], today: string): DueItem[] {
  return deals
    .filter((d) => d.status === "active")
    .flatMap((d) =>
      d.deliverables
        .flatMap((x) => (!x.done && x.due ? [{ deal: d, x, due: x.due, inDays: daysBetween(today, x.due) }] : []))
    )
    .filter(({ inDays }) => inDays >= 0 && inDays <= 6)
    .sort((a, b) => a.inDays - b.inDays)
    .map(({ deal, x, due, inDays }) => ({
      key: deal.id + x.task,
      day: inDays === 0 ? "Today" : inDays === 1 ? "Tomorrow" : formatDay(due),
      task: x.task,
      brand: deal.brand,
    }));
}

/** The deal's deadline: the one the brand gave, else the latest deliverable date, else null. */
export function dealDeadline(deal: Deal): string | null {
  if (deal.analysis?.deadline_date) return deal.analysis.deadline_date;
  const dates = deal.deliverables.flatMap((d) => (d.due ? [d.due] : [])).sort();
  return dates.length ? dates[dates.length - 1] : null;
}

/** Risk cards for a deal: saved analysis first, then sample risks. */
export function dealRisks(deal: Deal) {
  return deal.analysis?.risks ?? deal.risks ?? [];
}

// ---- Money flow chart (home) ----

export const FLOW_RANGES = ["1W", "1M", "3M", "1Y", "All"] as const;
export type FlowRange = (typeof FLOW_RANGES)[number];
/** paid: money in so far in the range (null after today). expected: paid plus open invoices due by that day. */
export type FlowPoint = { date: string; paid: number | null; expected: number };

const SPAN: Record<Exclude<FlowRange, "All">, number> = { "1W": 7, "1M": 30, "3M": 90, "1Y": 365 };

/**
 * Daily points for the money chart, from the real deals. The paid line is cumulative payments
 * received in the range, up to today. The expected line adds each open invoice's balance on its
 * due date, and runs a little past today so upcoming payments show.
 */
export function getMoneyFlow(deals: Deal[], today: string, range: FlowRange): FlowPoint[] {
  const payments = deals.flatMap((d) => d.payments).filter((p) => p.on <= today);
  const dues = deals
    .filter((d) => d.status === "invoiced" && d.paymentDueOn && balance(d) > 0)
    .map((d) => ({ on: d.paymentDueOn as string, amount: balance(d) }));

  let span: number;
  if (range === "All") {
    const first = [...payments.map((p) => p.on), ...dues.map((x) => x.on), ...deals.map((d) => d.receivedOn)].sort()[0] ?? today;
    span = Math.max(7, daysBetween(first, today) + 1);
  } else {
    span = SPAN[range];
  }
  const start = addDays(today, -(span - 1));
  const end = addDays(today, Math.max(2, Math.round(span * 0.25)));

  const inRange = payments.filter((p) => p.on >= start);
  const points: FlowPoint[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) {
    const upTo = date < today ? date : today;
    const paid = inRange.filter((p) => p.on <= upTo).reduce((s, p) => s + p.amount, 0);
    const due = dues.filter((x) => x.on >= start && x.on <= date).reduce((s, x) => s + x.amount, 0);
    points.push({ date, paid: date <= today ? paid : null, expected: paid + due });
  }
  return points;
}
