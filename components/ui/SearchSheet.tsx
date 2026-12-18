"use client";

import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { realTodayInLagos } from "@/lib/clock";
import { daysLate, STATUS_LABEL } from "@/lib/deals";
import { getSampleDeals, type Deal } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals } from "@/lib/store";
import { pill } from "../DealCard";
import { StatusIcon } from "../StatusPill";
import Sheet from "./Sheet";
import { useUI } from "./UIProvider";

/** Search deals by brand or deliverable. Read only: it lists matches and links to them. */
export default function SearchSheet() {
  const { searchOpen, setSearchOpen } = useUI();
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [deals, setDeals] = useState<Deal[]>([]);

  useEffect(() => setSearchOpen(false), [pathname, setSearchOpen]);
  useEffect(() => {
    if (!searchOpen) return;
    setQ("");
    setDeals(mergeDeals(getSampleDeals(realTodayInLagos()), loadUserDeals()));
  }, [searchOpen]);

  const today = realTodayInLagos();
  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return deals.slice(0, 6);
    return deals.filter((d) => d.brand.toLowerCase().includes(term) || d.deliverables.some((x) => x.task.toLowerCase().includes(term)));
  }, [q, deals]);

  return (
    <Sheet open={searchOpen} onClose={() => setSearchOpen(false)} title="Search">
      <label className="relative mt-2 block">
        <span className="sr-only">Search deals</span>
        <Search size={18} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Brand or deliverable"
          className="h-12 w-full rounded-xl border border-card-border bg-app pl-10 pr-3 text-[16px] text-ink outline-none transition-colors duration-200 placeholder:text-ink-muted focus:border-primary"
        />
      </label>
      <ul className="mt-3 divide-y divide-hairline">
        {matches.map((d) => {
          const p = pill(d, daysLate(d, today));
          return (
            <li key={d.id}>
              <Link href={`/deals/${encodeURIComponent(d.id)}`} className="flex min-h-[56px] items-center gap-3 py-2" data-press>
                <StatusIcon tone={p.tone} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-ink">{d.brand}</span>
                  <span className="block text-[13px] text-ink-secondary">{STATUS_LABEL[d.status]}</span>
                </span>
                <ChevronRight size={18} className="text-ink-muted" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
        {matches.length === 0 && <li className="py-6 text-center text-[14px] text-ink-secondary">No deals match.</li>}
      </ul>
    </Sheet>
  );
}
