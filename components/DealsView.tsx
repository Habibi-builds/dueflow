"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { getAttentionItems, getDueThisWeek, getStats } from "@/lib/deals";
import { getSampleDeals, type Deal, type DealStatus } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals, takeAccepted, takeJustAdded, takeMoved, type AcceptedNote } from "@/lib/store";
import AttentionList from "./AttentionList";
import DueThisWeek from "./DueThisWeek";
import PastePanel from "./PastePanel";
import AcceptedNotice from "./home/AcceptedNotice";
import DealList from "./home/DealList";
import Hero from "./home/Hero";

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

  const [accepted, setAccepted] = useState<AcceptedNote | null>(null);

  useEffect(() => {
    setUserDeals(loadUserDeals());
    setJustAddedId(takeJustAdded());
    const note = takeAccepted();
    if (note) setAccepted(note);
    const m = takeMoved();
    if (Object.keys(m).length === 0) return;
    setMoved(m);
    const timer = setTimeout(() => setMoved({}), 450);
    return () => clearTimeout(timer);
  }, []);

  const deals = useMemo(() => mergeDeals(sample, userDeals), [sample, userDeals]);
  const boardDeals = useMemo(() => deals.map((d) => (moved[d.id] ? { ...d, status: moved[d.id] } : d)), [deals, moved]);

  const stats = getStats(deals, today);

  return (
    <MotionConfig reducedMotion="user">
      {accepted && <AcceptedNotice note={accepted} onClose={() => setAccepted(null)} />}
      <div className="mt-5 grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="lg:col-start-1 lg:row-start-1">
          <Hero owed={stats[0]} paidThisMonth={stats[2]} deals={deals} today={today} />
        </div>
        <div className="hidden md:block lg:col-start-2 lg:row-start-1">
          <PastePanel />
        </div>
        {/* Right column on desktop: the two cards stack, whatever the deal list's height.
            On smaller screens the wrapper drops out and "Due this week" goes last. */}
        <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-5">
          <AttentionList items={getAttentionItems(deals, today)} />
          <div className="order-last lg:order-none">
            <DueThisWeek items={getDueThisWeek(deals, today)} />
          </div>
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          <DealList deals={boardDeals} today={today} justAddedId={justAddedId} />
        </div>
      </div>
    </MotionConfig>
  );
}
