import DealDetail from "@/components/deal/DealDetail";
import { todayInLagos } from "@/lib/dates";

// Deals live in the browser (sample data plus localStorage), so the page reads them on the client.
export const dynamic = "force-dynamic";

export default function DealPage({ params }: { params: { id: string } }) {
  return <DealDetail id={decodeURIComponent(params.id)} today={todayInLagos()} />;
}
