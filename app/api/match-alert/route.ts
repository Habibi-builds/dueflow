import { NextResponse } from "next/server";
import { matchAlert } from "@/lib/match-alert";
import type { OpenInvoice } from "@/lib/payments-types";

export async function POST(req: Request) {
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Send alert text and open invoices." }, { status: 400 }); }
  if (typeof body?.text !== "string" || !body.text.trim() || body.text.length > 8000 || !Array.isArray(body.invoices) || body.invoices.length > 100 ||
      !body.invoices.every((i: OpenInvoice) => i && typeof i.id === "string" && i.id.length > 0 && i.id.length <= 200 && typeof i.number === "string" && /^INV-\d{4,20}$/.test(i.number) && typeof i.brand === "string" && !!i.brand.trim() && i.brand.length <= 120 && Number.isSafeInteger(i.balance) && i.balance > 0)) {
    return NextResponse.json({ error: "Check the alert text and open invoices (id, number, brand, balance)." }, { status: 400 });
  }
  // Deterministic sample-only matching. No model can invent an amount or invoice.
  return NextResponse.json(matchAlert(body.text, body.invoices));
}
