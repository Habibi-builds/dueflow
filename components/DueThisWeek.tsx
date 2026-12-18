"use client";

import { motion } from "framer-motion";
import { CalendarClock } from "lucide-react";
import type { DueItem } from "@/lib/deals";
import SectionLabel from "./SectionLabel";
import { StatusIcon } from "./StatusPill";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function DueThisWeek({ items }: { items: DueItem[] }) {
  return (
    <section aria-label="Due this week" className="rounded-tile border border-hairline bg-card p-3 shadow-card md:p-4">
      <SectionLabel className="px-2 pt-1">Due this week</SectionLabel>
      {items.length === 0 ? (
        <p className="px-2 py-4 text-[14px] text-ink-secondary">Nothing due this week.</p>
      ) : (
        <ul className="mt-1 flex flex-col">
          {items.map((i, n) => (
            <motion.li
              key={i.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE, delay: n * 0.05 }}
              className="flex min-h-[56px] items-center gap-3 px-2 py-2"
            >
              <StatusIcon tone="active" icon={CalendarClock} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-ink">{i.task}</span>
                <span className="block text-[13px] text-ink-secondary">{i.brand}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-[13px] font-medium text-ink">{i.day}</span>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}
