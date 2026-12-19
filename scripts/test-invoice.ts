import assert from "node:assert/strict";
import { buildInvoice, invoiceNumber, invoiceText } from "../lib/invoice";
import { getSampleDeals } from "../lib/sample-deals";
import { getMoneyFlow, getStats } from "../lib/deals";

const today = "2026-12-18";
const deals = getSampleDeals(today);
const byId = (id: string) => deals.find((d) => d.id === id)!;
assert.deepEqual(deals.map((d) => `${d.brand}:${d.status}:${d.fee}`), [
  "Kola Kitchen:new_offer:150000", "Lumi Hair:active:90000", "Ajo Circle:invoiced:120000",
  "Glow Lab:paid:150000", "Tasty Bites:paid:60000", "Naija Fit Club:paid:120000", "Zobo Republic:paid:40000",
]);
assert.deepEqual(deals.map((d) => invoiceNumber(d.id)), ["INV-0007", "INV-0006", "INV-0005", "INV-0004", "INV-0003", "INV-0002", "INV-0001"]);
for (const d of deals) {
  assert.match(d.brandWhatsApp!, /^234800000000\d$/);
  assert.match(d.brandEmail!, /\.example\.com$/);
  for (const r of d.risks ?? []) assert.ok(d.message!.includes(r.quote), `quote not in message: ${r.quote}`);
  if (d.status === "paid") assert.equal(d.payments.reduce((s, p) => s + p.amount, 0), d.fee, `${d.brand} paid in full`);
}
assert.equal(byId("kola-kitchen").risks!.length, 2);
const steps = byId("lumi-hair").plan!;
assert.equal(steps.filter((s) => s.done).length, 2);
assert.equal(steps.find((s) => !s.done)!.due, "2026-12-20");
assert.deepEqual(getStats(deals, today).map((s) => s.amount), [210000, 120000, 150000]);
const flow = getMoneyFlow(deals, today, "3M");
assert.equal(flow.find((p) => p.date === today)!.paid, 370000);

// Part paid: half of the fee already received.
const half = { ...byId("lumi-hair"), fee: 200000, payments: [{ amount: 100000, on: "2026-12-12" }] };
const part = buildInvoice(half, today);
assert.equal(part.number, "INV-0006");
assert.equal(part.balance, 100000);
assert.equal(part.dueOn, "2026-12-25");
assert.equal(part.items.length, 1);
assert.match(part.items[0].description, /2 reels/);
const ajo = buildInvoice(byId("ajo-circle"), today);
assert.equal(ajo.number, "INV-0005");
assert.equal(ajo.dueOn, "2026-12-15");
assert.equal(ajo.status, "Overdue");
assert.equal(ajo.balance, 120000);
assert.equal(buildInvoice(byId("tasty-bites"), today).balance, 0);
assert.equal(buildInvoice(byId("tasty-bites"), today).status, "Paid");
const agreement = { ...deals[0], analysis: { upfront_amount: 50000, payment_terms_text: "Net 14", payment_due_date: null } as NonNullable<typeof deals[0]["analysis"]> };
assert.equal(buildInvoice(agreement, today).balance, 100000);
assert.equal(buildInvoice(agreement, today).dueOn, "2027-01-01");
assert.equal(buildInvoice({ ...agreement, payments: [{ amount: 50000, on: today }] }, today).balance, 100000);
assert.equal(buildInvoice({ ...agreement, payments: [{ amount: 75000, on: today }] }, today).balance, 75000);
assert.equal(buildInvoice({ ...agreement, fee: null }, today).balance, null);
assert.equal(buildInvoice({ ...agreement, fee: null }, today).status, "Fee needed");
assert.equal(invoiceNumber("saved-test"), invoiceNumber("saved-test"));
assert.notEqual(invoiceNumber("saved-test"), invoiceNumber("saved-other"));
assert.match(invoiceText(part), /Sample Bank, 0000000000/);
assert.match(invoiceText(part), /100,000/);
console.log("Invoice checks passed: sample totals, paid, overdue, upfront deduplication, unknown fee, net terms and stable numbers.");
