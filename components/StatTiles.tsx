import CountUp from "./CountUp";
import type { Stat } from "@/lib/deals";

const TONE: Record<Stat["tone"], string> = {
  default: "text-ink",
  red: "text-late",
  green: "text-primary",
};

export default function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
      {stats.map((t) => (
        <div key={t.label} className="rounded-tile border border-hairline bg-card p-5 shadow-card">
          <p className="text-[14px] font-medium text-ink-secondary">{t.label}</p>
          <CountUp value={t.amount} className={`num mt-1 block text-[30px] font-semibold leading-tight ${TONE[t.tone]}`} />
          <p className="mt-1 text-[13px] text-ink-secondary">{t.note}</p>
        </div>
      ))}
    </section>
  );
}
