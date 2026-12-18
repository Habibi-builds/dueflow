import PayReturn from "@/components/paystack/PayReturn";

export const metadata = { title: "Payment check · dueflow" };

/** Paystack sends the payer back here with ?reference= (and ?trxref=). */
export default function PayReturnPage({ searchParams }: { searchParams: { reference?: string; trxref?: string } }) {
  const reference = (searchParams.reference || searchParams.trxref || "").slice(0, 100);
  return <PayReturn reference={reference} />;
}
