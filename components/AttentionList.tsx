"use client";

import { motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import type { AttentionItem } from "@/lib/deals";
import SectionLabel from "./SectionLabel";

const DOT: Record<AttentionItem["tone"], { halo: string; dot: string }> = {
  red: { halo: "bg-[#fee2e2]", dot: "bg-[#b91c1c]" },
  amber: { halo: "bg-[#fef3c7]", dot: "bg-[#92400e]" },
};

const EASE = [0.22, 1, 0.36, 1] as const;

export default function AttentionList({ items }: { items: AttentionItem[] }) {
  return (
    <MotionConfig reducedMotion="user">
      <section className="rounded-tile border border-card-border bg-card p-5 shadow-card lg:col-span-2">
        <SectionLabel>Needs your attention</SectionLabel>
        {items.length === 0 ? (
          <p className="mt-4 text-[14px] text-ink-secondary">Nothing needs you right now.</p>
        ) : (
          <motion.ul
            className="mt-2 divide-y divide-card-border"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          >
            {items.map((item) => (
              <motion.li
                key={item.id}
                className="flex items-center gap-3 py-3"
                variants={{
                  hidden: { opacity: 0, x: -12 },
                  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
                }}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${DOT[item.tone].halo}`}>
                  <span className={`h-2 w-2 rounded-full ${DOT[item.tone].dot}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-ink">{item.title}</p>
                  <p className="text-[14px] text-ink-secondary">{item.detail}</p>
                </div>
                <Link
                  href={item.href}
                  className="shrink-0 rounded-lg border border-card-border bg-card px-3 py-1.5 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {item.action}
                </Link>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>
    </MotionConfig>
  );
}
