import AttentionList from "@/components/AttentionList";
import DealsBoard from "@/components/DealsBoard";
import DueThisWeek from "@/components/DueThisWeek";
import PageHeader from "@/components/PageHeader";
import PastePanel from "@/components/PastePanel";
import StatTiles from "@/components/StatTiles";
import { todayInLagos } from "@/lib/dates";
import { getAttentionItems, getDueThisWeek, getStats } from "@/lib/deals";
import { getSampleDeals } from "@/lib/sample-deals";

// Render per request so the date and everything worked out from it stay current.
export const dynamic = "force-dynamic";

export default function DealsPage() {
  const today = todayInLagos();
  const deals = getSampleDeals(today);

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-6 md:px-8 md:py-8">
      <PageHeader title="Deals" />
      <StatTiles stats={getStats(deals, today)} />
      <PastePanel />
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AttentionList items={getAttentionItems(deals, today)} />
        <DueThisWeek items={getDueThisWeek(deals, today)} />
      </div>
      <DealsBoard deals={deals} today={today} />
    </div>
  );
}
