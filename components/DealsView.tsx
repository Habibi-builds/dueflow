"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { getAttentionItems, getDueThisWeek, getStats } from "@/lib/deals";
import { getSampleDeals, type Deal, type DealStatus } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals, takeJustAdded, takeMoved } from "@/lib/store";
import AttentionList from "./AttentionList";
import DealsBoard from "./DealsBoard";
import DueThisWeek from "./DueThisWeek";
import PastePanel from "./PastePanel";
import StatTiles from "./StatTiles";

/**
 * The Deals page body: sample deals merged with deals saved in this browser.
 * today may be a "pretend today"; sample deals are always dated from the real day (sampleDay).
 */
export default function DealsView({ today, sampleDay }: { today: string; sampleDay: string }) {
  const sample = useMemo(() => getSampleDeals(sampleDay), [sampleDay]);
  const [userDeals, setUserDeals] = useState<Deal[]>([]);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  // Deals whose status changed on the deal page: shown in their old column first, then moved.
  const [moved, setMoved] = useState<Record<string, DealStatus>>({});

  useEffect(() => {
    setUserDeals(loadUserDeals());
    setJustAddedId(takeJustAdded());
    const m = takeMoved();
    if (Object.keys(m).length === 0) return;
    setMoved(m);
    const timer = setTimeout(() => setMoved({}), 450);
    return () => clearTimeout(timer);
  }, []);

  const deals = useMemo(() => mergeDeals(sample, userDeals), [sample, userDeals]);
  const boardDeals = useMemo(() => deals.map((d) => (moved[d.id] ? { ...d, status: moved[d.id] } : d)), [deals, moved]);

  return (
    <MotionConfig reducedMotion="user">
      <StatTiles stats={getStats(deals, today)} />
      <PastePanel />
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AttentionList items={getAttentionItems(deals, today)} />
        <DueThisWeek items={getDueThisWeek(deals, today)} />
      </div>
      <DealsBoard deals={boardDeals} today={today} justAddedId={justAddedId} />
    </MotionConfig>
  );
}
