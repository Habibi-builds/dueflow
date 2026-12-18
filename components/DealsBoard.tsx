"use client";

import { LayoutGroup } from "framer-motion";
import { STATUS_LABEL, STATUS_ORDER } from "@/lib/deals";
import type { Deal } from "@/lib/sample-deals";
import DealCard from "./DealCard";
import SectionLabel from "./SectionLabel";

type Props = { deals: Deal[]; today: string; justAddedId: string | null };

/** Four columns on wide screens; on mobile the columns stack into a list grouped by status. */
export default function DealsBoard({ deals, today, justAddedId }: Props) {
  return (
    <LayoutGroup>
      <section aria-label="Deals board" className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 xl:gap-4">
        {STATUS_ORDER.map((status) => {
          const inColumn = deals.filter((d) => d.status === status);
          return (
            <div key={status}>
              <div className="mb-3 flex items-center gap-2">
                <SectionLabel>{STATUS_LABEL[status]}</SectionLabel>
                <span className="text-[13px] font-semibold tabular-nums text-ink-secondary">{inColumn.length}</span>
              </div>
              <div className="flex flex-col gap-3">
                {inColumn.length === 0 ? (
                  <p className="rounded-card border border-dashed border-card-border px-4 py-6 text-center text-[14px] text-ink-secondary">
                    No deals here
                  </p>
                ) : (
                  inColumn.map((deal) => (
                    <DealCard key={deal.id} deal={deal} today={today} justAdded={deal.id === justAddedId} />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </section>
    </LayoutGroup>
  );
}
