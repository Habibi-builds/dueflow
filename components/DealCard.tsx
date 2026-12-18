import { amountPaid, balance, daysLate, deliverablesLine, plural } from "@/lib/deals";
import { formatShortDate } from "@/lib/dates";
import { formatNaira } from "@/lib/format";
import type { Deal } from "@/lib/sample-deals";
import StatusPill, { type PillTone } from "./StatusPill";

function pill(deal: Deal, late: number): { tone: PillTone; label: string } {
  if (late > 0) return { tone: "overdue", label: `${plural(late, "day")} late` };
  switch (deal.status) {
    case "new_offer":
      return deal.unclearTerms.length
        ? { tone: "clarify", label: `${deal.unclearTerms.length} to clarify` }
        : { tone: "neutral", label: "New" };
    case "active":
      return { tone: "active", label: "Active" };
    case "invoiced":
      return { tone: "waiting", label: "Waiting" };
    case "paid":
      return { tone: "paid", label: "Paid" };
  }
}

function moneyLine(deal: Deal, late: number): { amount: string; amountClass: string; aside: string } {
  switch (deal.status) {
    case "new_offer":
      return { amount: formatNaira(deal.fee), amountClass: "text-ink", aside: `Offered ${formatShortDate(deal.receivedOn)}` };
    case "active": {
      const paid = amountPaid(deal);
      const next = deal.deliverables.find((d) => !d.done);
      return {
        amount: formatNaira(deal.fee),
        amountClass: "text-ink",
        aside: paid > 0 ? `${formatNaira(paid)} paid` : next ? `Next ${formatShortDate(next.due)}` : "",
      };
    }
    case "invoiced":
      return {
        amount: `${formatNaira(balance(deal))} owed`,
        amountClass: late > 0 ? "text-[#b91c1c]" : "text-ink",
        aside: deal.paymentDueOn ? `Due ${formatShortDate(deal.paymentDueOn)}` : "",
      };
    case "paid": {
      const last = deal.payments[deal.payments.length - 1];
      return {
        amount: formatNaira(amountPaid(deal)),
        amountClass: "text-primary",
        aside: last ? `Paid ${formatShortDate(last.on)}` : "",
      };
    }
  }
}

export default function DealCard({ deal, today }: { deal: Deal; today: string }) {
  const late = daysLate(deal, today);
  const p = pill(deal, late);
  const m = moneyLine(deal, late);

  return (
    <article
      className={`rounded-card border bg-card p-4 shadow-card transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        late > 0 ? "border-[#b91c1c]" : "border-card-border"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[15px] font-bold text-ink">{deal.brand}</h3>
        <StatusPill tone={p.tone}>{p.label}</StatusPill>
      </div>
      <p className="mt-1 truncate text-[14px] text-ink-secondary">{deliverablesLine(deal)}</p>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className={`text-[15px] font-semibold tabular-nums ${m.amountClass}`}>{m.amount}</span>
        <span className="text-[13px] text-ink-secondary">{m.aside}</span>
      </div>
    </article>
  );
}
