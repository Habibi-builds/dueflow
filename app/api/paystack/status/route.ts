import { NextResponse } from "next/server";
import { paystackKey } from "@/lib/paystack";

export const dynamic = "force-dynamic";

/** GET -> { enabled }. True only when a Paystack TEST key is set. The page hides Paystack otherwise. */
export async function GET() {
  const state = paystackKey();
  if (!state.ok && state.reason === "live") console.error("[paystack] PAYSTACK_SECRET_KEY is not a test key (sk_test_). Paystack is turned off.");
  return NextResponse.json({ enabled: state.ok, mode: "test" });
}
