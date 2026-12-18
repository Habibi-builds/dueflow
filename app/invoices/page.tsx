import InvoicesView from "@/components/invoices/InvoicesView";
import PageHeader from "@/components/PageHeader";
import { realTodayInLagos } from "@/lib/clock";
import { serverDemoActive, serverToday } from "@/lib/server-today";

export const dynamic = "force-dynamic";

export default function InvoicesPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 py-6 md:px-8 md:py-8">
      <PageHeader title="Invoices" today={serverToday()} demo={serverDemoActive()} />
      <InvoicesView today={serverToday()} sampleDay={realTodayInLagos()} />
    </div>
  );
}
