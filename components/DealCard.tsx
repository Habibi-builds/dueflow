"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { amountPaid, balance, daysLate, deliverablesLine, plural } from "@/lib/deals";
import { formatShortDate } from "@/lib/dates";
import { formatNaira } from "@/lib/format";
import type { Deal } from "@/lib/sample-deals";
import StatusPill, { type PillTone } from "./StatusPill";
import { useUI } from "./ui/UIProvider";

const EASE = [0.22, 1, 0.36, 1] as const;

/** The status pill for a deal, shared by the board card and the deal page. */
export function pill(deal: Deal, late: number): { tone: PillTone; label: string } {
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

/** Amount and a short aside for a deal, shared by board cards and list rows. */
export function moneyLine(deal: Deal, late: number): { amount: string; amountClass: string; aside: string } {
  const fee = deal.fee === null ? "Fee not stated" : formatNaira(deal.fee);
  const feeClass = deal.fee === null ? "text-clarify" : "text-ink";
  switch (deal.status) {
    case "new_offer":
      return { amount: fee, amountClass: feeClass, aside: `Offered ${formatShortDate(deal.receivedOn)}` };
    case "active": {
      const paid = amountPaid(deal);
      const next = deal.deliverables.find((d) => !d.done && d.due);
      return {
        amount: fee,
        amountClass: feeClass,
        aside: paid > 0 ? `${formatNaira(paid)} paid` : next?.due ? `Next ${formatShortDate(next.due)}` : "",
      };
    }
    case "invoiced":
      return {
        amount: `${formatNaira(balance(deal))} owed`,
        amountClass: late > 0 ? "text-late" : "text-ink",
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

type Props = { deal: Deal; today: string; justAdded?: boolean };

export default function DealCard({ deal, today, justAdded = false }: Props) {
  const late = daysLate(deal, today);
  const p = pill(deal, late);
  const m = moneyLine(deal, late);
  const { mask } = useUI();

  return (
    <Link
      href={`/deals/${deal.id}`}
      aria-label={`${deal.brand}: ${p.label}. Open deal`}
      data-press
      className="block rounded-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
    <motion.article
      layout
      layoutId={deal.id}
      initial={justAdded ? { opacity: 0, y: 8, scale: 0.97 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -1 }}
      transition={{ duration: 0.3, ease: EASE, delay: justAdded ? 0.15 : 0 }}
      className={`rounded-card border bg-card p-4 shadow-card ${late > 0 ? "border-late" : "border-hairline"}`}
    >
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[15px] font-semibold text-ink">{deal.brand}</h3>
        <StatusPill tone={p.tone}>{p.label}</StatusPill>
      </div>
      <p className="mt-1 truncate text-[14px] text-ink-secondary">{deliverablesLine(deal) || "No deliverables listed"}</p>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className={`text-[15px] font-semibold tabular-nums ${m.amountClass}`}>{mask(m.amount)}</span>
        <span className="text-[13px] text-ink-secondary">{mask(m.aside)}</span>
      </div>
    </motion.article>
    </Link>
  );
}
