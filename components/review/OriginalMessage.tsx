"use client";

import { useMemo } from "react";
import type { Risk } from "@/lib/analysis-types";
import { highlightSegments } from "@/lib/highlights";
import { plural } from "@/lib/deals";
import SectionLabel from "../SectionLabel";

const MARK: Record<Risk["severity"], { base: string; active: string }> = {
  high: { base: "bg-[#fee2e2]", active: "ring-2 ring-[#b91c1c]" },
  medium: { base: "bg-[#fef3c7]", active: "ring-2 ring-[#92400e]" },
};

type Props = {
  practice?: boolean;
  message: string;
  risks: Risk[];
  active: number | null;
  onActive: (risk: number | null) => void;
};

export default function OriginalMessage({ message, risks, active, onActive, practice = false }: Props) {
  const segments = useMemo(() => highlightSegments(message, risks.map((r) => r.quote)), [message, risks]);
  const highlighted = segments.filter((s) => s.risk !== null).length;

  return (
    <section className="rounded-tile border border-card-border bg-card p-5 shadow-card lg:sticky lg:top-8">
      <SectionLabel>Original message</SectionLabel>
      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-[1.75] text-ink">
        {segments.map((s, i) =>
          s.risk === null ? (
            <span key={i}>{s.text}</span>
          ) : (
            <mark
              key={i}
              tabIndex={0}
              data-risk={s.risk}
              aria-describedby={`risk-${s.risk}`}
              onMouseEnter={() => onActive(s.risk)}
              onMouseLeave={() => onActive(null)}
              onFocus={() => onActive(s.risk)}
              onBlur={() => onActive(null)}
              className={`rounded px-0.5 text-ink transition-shadow duration-200 focus:outline-none ${MARK[risks[s.risk].severity].base} ${
                active === s.risk ? MARK[risks[s.risk].severity].active : ""
              }`}
            >
              {s.text}
            </mark>
          )
        )}
      </p>
      <p className="mt-4 text-[13px] text-ink-secondary">
        {practice
          ? "Not read. Practice mode only knows its sample messages."
          : highlighted
            ? `${plural(highlighted, "line")} highlighted. Hover or tap one to see why.`
            : "Nothing highlighted. No risky lines found."}
      </p>
    </section>
  );
}
