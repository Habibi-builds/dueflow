import assert from "node:assert/strict";
import { reminderStage } from "../lib/reminders";
import { buildInvoice } from "../lib/invoice";
import { getSampleDeals } from "../lib/sample-deals";
import { addDays, todayInLagos } from "../lib/dates";
import { getToday, setDemoDate, isISODate } from "../lib/demo-date";
import { longDate, mockReminder } from "../lib/ai/reminder-mock";
import { SAMPLE_ALERTS } from "../lib/ai/match-alert-mock";
import { matchAlert, creditedAmounts } from "../lib/match-alert";
import { markDealPaid } from "../lib/payment-actions";
import { loadUserDeals } from "../lib/store";
import { POST as reminderPOST } from "../app/api/reminder/route";
import { POST as matchPOST } from "../app/api/match-alert/route";
import type { ReminderRequest } from "../lib/payments-types";

async function main() {
  const previousMock = process.env.AI_MOCK;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = async () => { networkCalls++; throw new Error("No network allowed in payment tests."); };
  process.env.AI_MOCK = "true";
  try {
    const today = "2026-12-18";
    const ajo = getSampleDeals(today).find(d => d.id === "ajo-circle")!;
    const invoice = buildInvoice(ajo, ajo.invoicedOn);
    const boundaries = [[-3, null], [-2, "upcoming"], [-1, "upcoming"], [0, "due_today"], [1, null], [2, null], [3, "late_3"], [6, "late_3"], [7, "late_7"], [13, "late_7"], [14, "late_14"], [30, "late_14"]] as const;
    for (const [offset, expected] of boundaries) assert.equal(reminderStage(ajo, invoice, addDays(invoice.dueOn, offset)), expected, `due offset ${offset}`);
    assert.equal(reminderStage({ ...ajo, status: "paid" }, invoice, today), "paid");
    const settled = { ...ajo, payments: [{ amount: 120000, on: today }] };
    assert.equal(reminderStage(settled, buildInvoice(settled, today), today), "paid");
    const unknown = { ...ajo, fee: null };
    assert.equal(reminderStage(unknown, buildInvoice(unknown, today), today), null);
    const futureInvoice = buildInvoice(ajo, "2026-12-01");
    assert.equal(futureInvoice.dueOn, invoice.dueOn);
    console.log("PASS: stage boundaries, paid and unknown fee; due dates remain fixed.");

    const memory = new Map<string, string>();
    const storage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); }, removeItem: (key: string) => { memory.delete(key); } };
    const sessionMemory = new Map<string, string>();
    const sessionStorage = { getItem: (key: string) => sessionMemory.get(key) ?? null, setItem: (key: string, value: string) => { sessionMemory.set(key, value); }, removeItem: (key: string) => { sessionMemory.delete(key); } };
    Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: storage, sessionStorage } });
    assert.equal(getToday(), todayInLagos());
    assert.equal(setDemoDate("2026-12-29"), true);
    assert.equal(getToday(), "2026-12-29");
    assert.equal(setDemoDate("2026-02-30"), false);
    assert.equal(isISODate("2028-02-29"), true);
    assert.equal(isISODate("2026-2-9"), false);
    assert.equal(setDemoDate(null), true);
    assert.equal(getToday(), todayInLagos());
    const paid = markDealPaid(ajo, today)!;
    assert.equal(paid.status, "paid");
    assert.equal(buildInvoice(paid, today).balance, 0);
    assert.equal(loadUserDeals()[0].payments.length, 1);
    markDealPaid(ajo, today);
    assert.equal(loadUserDeals()[0].payments.length, 1, "repeat click must not duplicate receipts");
    const partial = { ...getSampleDeals(today).find(d => d.id === "lumi-hair")!, fee: 200000, payments: [{ amount: 100000, on: today }], status: "invoiced" as const };
    const partialPaid = markDealPaid(partial, today)!;
    assert.equal(partialPaid.payments.reduce((sum, p) => sum + p.amount, 0), 200000);
    Object.defineProperty(globalThis, "window", { configurable: true, get() { throw new Error("Storage blocked"); } });
    assert.equal(getToday(), todayInLagos());
    assert.equal(setDemoDate(today), false);
    assert.equal(markDealPaid(ajo, today), null);
    Reflect.deleteProperty(globalThis, "window");
    assert.equal(getToday(), todayInLagos());
    console.log("PASS: demo date validation, reset, SSR and blocked storage; persistent and idempotent payment updates.");

    const open = [{ id: ajo.id, number: invoice.number, brand: ajo.brand, balance: 120000 }];
    assert.equal(matchAlert(SAMPLE_ALERTS.matching, open).invoice?.id, ajo.id);
    assert.equal(matchAlert(SAMPLE_ALERTS.unmatched, open).invoice, null);
    assert.equal(matchAlert("CREDIT NGN 1120,000.00 Ajo Circle", open).invoice, null);
    assert.equal(matchAlert("CREDIT NGN 120,000.50 Ajo Circle", open).invoice, null);
    assert.equal(matchAlert("CREDIT\nNGN 20,000.00\nBalance NGN 120,000.00\nAjo Circle", open).invoice, null);
    assert.equal(matchAlert("DEBIT NGN 120,000.00 Ajo Circle", open).invoice, null);
    assert.equal(matchAlert("CREDIT\nReference: 120000\nAjo Circle", open).invoice, null);
    assert.equal(matchAlert("CREDIT NGN 120,000.00 no brand or reference", open).invoice, null);
    assert.equal(matchAlert(SAMPLE_ALERTS.matching, [...open, { ...open[0], id: "duplicate" }]).invoice, null);
    assert.equal(matchAlert("CREDIT NGN 120,000.00 INV-00050", open).invoice, null);
    assert.equal(matchAlert("CREDIT NGN 120,000.00 INV-0005", open).amount, 120000);
    assert.deepEqual(creditedAmounts("CREDIT\nNGN 120000.00\nAvailable balance: NGN 500000.00"), [120000]);
    console.log("PASS: sample alerts, exact amount evidence, debit/balance/reference rejection and ambiguous matches.");

    const payload: ReminderRequest = { stage: "late_3", tone: "friendly", invoice: { number: invoice.number, brand: ajo.brand, balance: 120000, dueOn: invoice.dueOn } };
    const stages = ["upcoming", "due_today", "late_3", "late_7", "late_14"] as const;
    for (const stage of stages) for (const tone of ["professional", "friendly", "firm", "pidgin"] as const) {
      const message = mockReminder({ ...payload, stage, tone });
      assert.ok(message.includes(invoice.number) && message.includes("120,000") && message.includes(longDate(invoice.dueOn)));
      assert.ok(!message.includes("\u2014"));
      assert.ok(message.split(/\s+/).length < 90);
    }
    const request = (body: unknown) => new Request("http://localhost:3200/api/reminder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    assert.equal((await reminderPOST(request(payload))).status, 200);
    assert.equal((await reminderPOST(request({ ...payload, stage: "paid" }))).status, 400);
    assert.equal((await reminderPOST(request({ ...payload, tone: "rude" }))).status, 400);
    assert.equal((await reminderPOST(request({ ...payload, invoice: { ...payload.invoice, balance: -1 } }))).status, 400);
    assert.equal((await reminderPOST(request({ ...payload, invoice: { ...payload.invoice, dueOn: "2026-02-30" } }))).status, 400);
    assert.equal((await reminderPOST(new Request("http://localhost:3200/api/reminder", { method: "POST", body: "{" }))).status, 400);
    // Live mode with no API key fails cleanly before any network call.
    const keys = { o: process.env.OPENROUTER_API_KEY, g: process.env.GEMINI_API_KEY, p: process.env.AI_PROVIDER };
    delete process.env.OPENROUTER_API_KEY; delete process.env.GEMINI_API_KEY; process.env.AI_PROVIDER = "openrouter";
    process.env.AI_MOCK = "false";
    assert.equal((await reminderPOST(request(payload))).status, 502);
    assert.equal((await matchPOST(request({ text: SAMPLE_ALERTS.matching, invoices: open }))).status, 502);
    process.env.AI_MOCK = "true";
    if (keys.o !== undefined) process.env.OPENROUTER_API_KEY = keys.o;
    if (keys.g !== undefined) process.env.GEMINI_API_KEY = keys.g;
    if (keys.p !== undefined) process.env.AI_PROVIDER = keys.p; else delete process.env.AI_PROVIDER;
    const matched = await matchPOST(request({ text: SAMPLE_ALERTS.matching, invoices: open }));
    assert.equal(matched.status, 200);
    assert.equal((await matched.json()).amount, 120000);
    assert.equal((await matchPOST(request({ text: SAMPLE_ALERTS.unmatched, invoices: open })).then(r => r.json())).invoice, null);
    assert.equal((await matchPOST(request({ text: SAMPLE_ALERTS.matching, invoices: [{ ...open[0], balance: "120000" }] }))).status, 400);
    assert.equal((await matchPOST(request({ text: "", invoices: open }))).status, 400);
    assert.equal(networkCalls, 0);
    console.log("PASS: 20 mock reminder variants, API validation, no-key live mode fails without network, alert route. Zero network calls.");
  } finally {
    globalThis.fetch = originalFetch;
    if (previousMock === undefined) delete process.env.AI_MOCK; else process.env.AI_MOCK = previousMock;
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow); else Reflect.deleteProperty(globalThis, "window");
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
