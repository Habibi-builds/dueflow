"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ChevronRight, CircleAlert, CircleCheck, CircleHelp, Clock, FileText, Inbox, LayoutList, Columns3, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { daysLate, deliverablesLine, type STATUS_ORDER } from "@/lib/deals";
import type { Deal, DealStatus } from "@/lib/sample-deals";
import { moneyLine, pill } from "../DealCard";
import DealsBoard from "../DealsBoard";
import SectionLabel from "../SectionLabel";
import { StatusIcon, TONE_STYLE } from "../StatusPill";
import { useUI } from "../ui/UIProvider";

const EASE = [0.22, 1, 0.36, 1] as const;
const VIEW_KEY = "dueflow.ui.dealsView.v1";

type Filter = "all" | (typeof STATUS_ORDER)[number];
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new_offer", label: "New" },
  { id: "active", label: "Active" },
  { id: "invoiced", label: "Invoiced" },
  { id: "paid", label: "Paid" },
];

function rowIcon(deal: Deal, late: number): LucideIcon {
  if (late > 0) return CircleAlert;
  const icons: Record<DealStatus, LucideIcon> = {
    new_offer: deal.unclearTerms.length ? CircleHelp : Inbox,
    active: Clock,
    invoiced: FileText,
    paid: CircleCheck,
  };
  return icons[deal.status];
}

/** One deal as a list row: tinted icon, brand, coloured status line, amount, chevron. */
function DealRow({ deal, today, justAdded, index }: { deal: Deal; today: string; justAdded: boolean; index: number }) {
  const { mask } = useUI();
  const late = daysLate(deal, today);
  const p = pill(deal, late);
  const m = moneyLine(deal, late);
  return (
    <motion.li
      layout="position"
      layoutId={`row-${deal.id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: EASE, delay: justAdded ? 0.15 : Math.min(index, 10) * 0.05 }}
    >
      <Link
        href={`/deals/${deal.id}`}
        aria-label={`${deal.brand}: ${p.label}. Open deal`}
        data-press
        className={`flex min-h-[68px] items-center gap-3 rounded-card px-3 py-2.5 transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          justAdded ? "ring-2 ring-primary/40" : ""
        }`}
      >
        <StatusIcon tone={p.tone} icon={rowIcon(deal, late)} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-ink">{deal.brand}</span>
          <span className="block truncate text-[13px]">
            <span className={TONE_STYLE[p.tone].text}>{p.label}</span>
            <span className="text-ink-secondary"> · {deliverablesLine(deal) || "No deliverables listed"}</span>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className={`text-[15px] font-semibold tabular-nums ${m.amountClass}`}>{mask(m.amount)}</span>
          {m.aside && <span className="text-[12px] text-ink-muted">{mask(m.aside)}</span>}
        </span>
        <ChevronRight size={18} strokeWidth={1.75} className="shrink-0 text-ink-muted" aria-hidden="true" />
      </Link>
    </motion.li>
  );
}

/** Deals as list rows with status filters; on 1024px and up, a List / Board toggle keeps the board. */
export default function DealList({ deals, today, justAddedId }: { deals: Deal[]; today: string; justAddedId: string | null }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"list" | "board">("list");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(VIEW_KEY) === "board") setView("board");
    } catch {
      /* list it is */
    }
  }, []);
  function choose(v: "list" | "board") {
    setView(v);
    try {
      window.localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* not saved */
    }
  }

  const shown = filter === "all" ? deals : deals.filter((d) => d.status === filter);
  const count = (f: Filter) => (f === "all" ? deals.length : deals.filter((d) => d.status === f).length);

  return (
    <section aria-label="Deals" className="rounded-tile border border-hairline bg-card p-3 shadow-card md:p-4">
      <div className="flex items-center justify-between gap-3 px-2 pt-1">
        <SectionLabel>Deals</SectionLabel>
        <div role="radiogroup" aria-label="Deals view" className="hidden gap-0.5 rounded-full bg-quiet p-0.5 lg:flex">
          {(
            [
              ["list", "List", LayoutList],
              ["board", "Board", Columns3],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => choose(id)}
              className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors duration-200 ${
                view === id ? "bg-card text-ink shadow-card" : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "board" ? (
        <div className="hidden px-2 pb-2 lg:block">
          <DealsBoard deals={deals} today={today} justAddedId={justAddedId} />
        </div>
      ) : null}

      <div className={view === "board" ? "lg:hidden" : ""}>
        <div role="radiogroup" aria-label="Filter deals" className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-200 ${
                filter === f.id ? "border-ink bg-ink text-white" : "border-card-border bg-card text-ink-secondary hover:text-ink"
              }`}
            >
              {f.label}
              <span className={`tabular-nums ${filter === f.id ? "text-white/70" : "text-ink-muted"}`}>{count(f.id)}</span>
            </button>
          ))}
        </div>
        <LayoutGroup>
          <motion.ul className="mt-2 flex flex-col">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((d, i) => (
                <DealRow key={d.id} deal={d} today={today} justAdded={d.id === justAddedId} index={i} />
              ))}
            </AnimatePresence>
          </motion.ul>
        </LayoutGroup>
        {shown.length === 0 && <p className="px-3 py-8 text-center text-[14px] text-ink-secondary">No deals here yet.</p>}
      </div>
    </section>
  );
}
