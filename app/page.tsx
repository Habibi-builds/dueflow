import DealsView from "@/components/DealsView";
import PageHeader from "@/components/PageHeader";
import { realTodayInLagos } from "@/lib/clock";
import { serverDemoActive, serverToday } from "@/lib/server-today";

// Render per request so the date and everything worked out from it stay current.
export const dynamic = "force-dynamic";

export default function DealsPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 md:px-8 md:py-8">
      <PageHeader title="Deals" today={serverToday()} demo={serverDemoActive()} />
      <DealsView today={serverToday()} sampleDay={realTodayInLagos()} />
    </div>
  );
}
