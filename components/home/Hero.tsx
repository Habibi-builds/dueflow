"use client";

import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import type { Stat } from "@/lib/deals";
import type { Deal } from "@/lib/sample-deals";
import CountUp from "../CountUp";
import { useUI } from "../ui/UIProvider";
import MoneyChart from "./MoneyChart";

/** "Owed to you" with the hide-amounts eye, the big number, money paid this month, and the chart. */
export default function Hero({ owed, paidThisMonth, deals, today }: { owed: Stat; paidThisMonth: Stat; deals: Deal[]; today: string }) {
  const { hidden, toggleHidden, money } = useUI();
  const Icon = hidden ? EyeOff : Eye;
  return (
    <section aria-label="Overview" className="rounded-tile border border-hairline bg-card p-5 shadow-card md:p-6">
      <div className="flex items-center gap-1.5">
        <p className="text-[14px] font-medium text-ink-secondary">Owed to you</p>
        <button
          type="button"
          onClick={toggleHidden}
          aria-pressed={hidden}
          aria-label={hidden ? "Show amounts" : "Hide amounts"}
          className="-my-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 hover:bg-quiet hover:text-ink"
        >
          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <CountUp value={owed.amount} className="num block text-[38px] font-semibold leading-tight text-ink md:text-[40px]" />
      <p className="mt-1 flex items-center gap-1 text-[14px] font-medium text-primary">
        <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
        {money(paidThisMonth.amount)} paid this month
      </p>
      <MoneyChart deals={deals} today={today} />
    </section>
  );
}
