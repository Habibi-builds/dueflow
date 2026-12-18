"use client";

import { motion, MotionConfig } from "framer-motion";
import { ChevronRight, CircleAlert, CircleHelp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { AttentionItem } from "@/lib/deals";
import SectionLabel from "./SectionLabel";
import { StatusIcon } from "./StatusPill";
import { useUI } from "./ui/UIProvider";

const EASE = [0.22, 1, 0.36, 1] as const;
const FIRST = 2;

/** "Needs attention": the top 1 or 2 items as compact rows, the rest behind "Show N more". */
export default function AttentionList({ items }: { items: AttentionItem[] }) {
  const { mask } = useUI();
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, FIRST);

  return (
    <MotionConfig reducedMotion="user">
      <section id="attention" aria-label="Needs attention" className="scroll-mt-20 rounded-tile border border-hairline bg-card p-3 shadow-card md:p-4">
        <SectionLabel className="px-2 pt-1">Needs attention</SectionLabel>
        {items.length === 0 ? (
          <p className="px-2 py-4 text-[14px] text-ink-secondary">Nothing needs you right now.</p>
        ) : (
          <ul className="mt-1 flex flex-col">
            {shown.map((item, i) => (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: EASE, delay: i * 0.05 }}
              >
                <Link
                  href={item.href}
                  data-press
                  className="flex min-h-[64px] items-center gap-3 rounded-card px-2 py-2 transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <StatusIcon tone={item.tone === "red" ? "overdue" : "clarify"} icon={item.tone === "red" ? CircleAlert : CircleHelp} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium text-ink">{mask(item.title)}</span>
                    <span className={`block text-[13px] ${item.tone === "red" ? "text-late" : "text-clarify"}`}>{item.detail}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-primary">
                    {item.action}
                    <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
        {items.length > FIRST && (
          <button
            type="button"
            onClick={() => setAll((a) => !a)}
            className="ml-2 mt-1 h-9 text-[13px] font-medium text-ink-secondary hover:text-ink"
          >
            {all ? "Show less" : `Show ${items.length - FIRST} more`}
          </button>
        )}
      </section>
    </MotionConfig>
  );
}
