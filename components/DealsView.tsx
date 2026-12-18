"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { getAttentionItems, getDueThisWeek, getStats } from "@/lib/deals";
import { getSampleDeals, type Deal } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals, takeJustAdded } from "@/lib/store";
import AttentionList from "./AttentionList";
import DealsBoard from "./DealsBoard";
import DueThisWeek from "./DueThisWeek";
import PastePanel from "./PastePanel";
import StatTiles from "./StatTiles";

/** The Deals page body: sample deals merged with deals saved in this browser. */
export default function DealsView({ today }: { today: string }) {
  const sample = useMemo(() => getSampleDeals(today), [today]);
  const [userDeals, setUserDeals] = useState<Deal[]>([]);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  useEffect(() => {
    setUserDeals(loadUserDeals());
    setJustAddedId(takeJustAdded());
  }, []);

  const deals = useMemo(() => mergeDeals(sample, userDeals), [sample, userDeals]);

  return (
    <MotionConfig reducedMotion="user">
      <StatTiles stats={getStats(deals, today)} />
      <PastePanel />
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AttentionList items={getAttentionItems(deals, today)} />
        <DueThisWeek items={getDueThisWeek(deals, today)} />
      </div>
      <DealsBoard deals={deals} today={today} justAddedId={justAddedId} />
    </MotionConfig>
  );
}
