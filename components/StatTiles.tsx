import CountUp from "./CountUp";
import type { Stat } from "@/lib/deals";

const TONE: Record<Stat["tone"], string> = {
  default: "text-ink",
  red: "text-[#b91c1c]",
  green: "text-primary",
};

export default function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      {stats.map((t) => (
        <div key={t.label} className="rounded-tile border border-card-border bg-card p-5 shadow-card">
          <p className="text-[13px] font-semibold uppercase tracking-[.6px] text-ink-secondary">{t.label}</p>
          <CountUp value={t.amount} className={`mt-2 block text-[24px] font-bold tabular-nums ${TONE[t.tone]}`} />
          <p className="mt-1 text-[14px] text-ink-secondary">{t.note}</p>
        </div>
      ))}
    </section>
  );
}
