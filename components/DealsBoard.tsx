import { STATUS_LABEL, STATUS_ORDER } from "@/lib/deals";
import type { Deal } from "@/lib/sample-deals";
import DealCard from "./DealCard";
import SectionLabel from "./SectionLabel";

/** Four columns on wide screens; on mobile the columns stack into a list grouped by status. */
export default function DealsBoard({ deals, today }: { deals: Deal[]; today: string }) {
  return (
    <section aria-label="Deals board" className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 xl:gap-4">
      {STATUS_ORDER.map((status) => {
        const inColumn = deals.filter((d) => d.status === status);
        return (
          <div key={status}>
            <div className="mb-3 flex items-center gap-2">
              <SectionLabel>{STATUS_LABEL[status]}</SectionLabel>
              <span className="text-[13px] font-semibold text-ink-secondary tabular-nums">{inColumn.length}</span>
            </div>
            <div className="flex flex-col gap-3">
              {inColumn.length === 0 ? (
                <p className="rounded-card border border-dashed border-card-border px-4 py-6 text-center text-[14px] text-ink-secondary">
                  No deals here
                </p>
              ) : (
                inColumn.map((deal) => <DealCard key={deal.id} deal={deal} today={today} />)
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
