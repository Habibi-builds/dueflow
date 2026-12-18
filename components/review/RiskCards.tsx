"use client";

import { motion } from "framer-motion";
import type { Risk } from "@/lib/analysis-types";
import SectionLabel from "../SectionLabel";
import StatusPill from "../StatusPill";

const EASE = [0.22, 1, 0.36, 1] as const;
const ACTIVE_BORDER: Record<Risk["severity"], string> = { high: "border-[#b91c1c]", medium: "border-[#92400e]" };

type Props = { risks: Risk[]; active: number | null; onActive: (risk: number | null) => void; practice?: boolean };

export default function RiskCards({ risks, active, onActive, practice = false }: Props) {
  return (
    <section>
      <SectionLabel>Worth clarifying before you accept</SectionLabel>
      {practice ? (
        <p className="mt-3 rounded-card border border-[#fef3c7] bg-[#fef3c7] px-4 py-3 text-[14px] text-[#92400e]">
          Not checked. Practice mode doesn&apos;t read new messages, so it can&apos;t say whether these terms are safe.
        </p>
      ) : risks.length === 0 ? (
        <p className="mt-3 rounded-card border border-card-border bg-card px-4 py-3 text-[14px] text-ink-secondary">
          Nothing worrying here. The terms look clear.
        </p>
      ) : (
        <motion.ul
          className="mt-3 flex flex-col gap-3"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } } }}
        >
          {risks.map((r, i) => (
            <motion.li
              key={i}
              id={`risk-${i}`}
              onMouseEnter={() => onActive(i)}
              onMouseLeave={() => onActive(null)}
              variants={{
                hidden: { opacity: 0, x: -12 },
                show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
              }}
              className={`rounded-card border bg-card p-4 shadow-card transition-colors duration-200 ${
                active === i ? ACTIVE_BORDER[r.severity] : "border-card-border"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15px] font-semibold text-ink">{r.title}</h3>
                <StatusPill tone={r.severity === "high" ? "overdue" : "clarify"}>
                  {r.severity === "high" ? "High risk" : "Medium risk"}
                </StatusPill>
              </div>
              <p className="mt-1 text-[14px] text-ink-secondary">{r.why}</p>
              <p className="mt-2 text-[13px] italic text-ink-secondary">“{r.quote}”</p>
              <p className="mt-3 rounded-lg bg-app px-3 py-2 text-[14px] text-ink">
                <span className="font-semibold">Try: </span>
                {r.suggestion}
              </p>
            </motion.li>
          ))}
        </motion.ul>
      )}
      <p className="mt-2 text-[12px] text-ink-secondary">Not legal advice.</p>
    </section>
  );
}
