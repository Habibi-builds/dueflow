import type { DueItem } from "@/lib/deals";
import SectionLabel from "./SectionLabel";

export default function DueThisWeek({ items }: { items: DueItem[] }) {
  return (
    <section className="rounded-tile border border-card-border bg-card p-5 shadow-card">
      <SectionLabel>Due this week</SectionLabel>
      {items.length === 0 ? (
        <p className="mt-4 text-[14px] text-ink-secondary">Nothing due this week.</p>
      ) : (
        <ul className="mt-2 divide-y divide-card-border">
          {items.map((i) => (
            <li key={i.key} className="flex gap-3 py-3">
              <span className="w-[92px] shrink-0 whitespace-nowrap text-[14px] font-semibold text-ink">{i.day}</span>
              <div className="min-w-0">
                <p className="text-[14px] text-ink">{i.task}</p>
                <p className="text-[13px] text-ink-secondary">{i.brand}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
