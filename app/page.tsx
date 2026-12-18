import DealsView from "@/components/DealsView";
import PageHeader from "@/components/PageHeader";
import { todayInLagos } from "@/lib/dates";

// Render per request so the date and everything worked out from it stay current.
export const dynamic = "force-dynamic";

export default function DealsPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 py-6 md:px-8 md:py-8">
      <PageHeader title="Deals" />
      <DealsView today={todayInLagos()} />
    </div>
  );
}
