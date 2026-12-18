// Runs the payment reminder drafter and the bank-alert matcher, then checks each answer.
// Prints a pass/fail table.
//
//   npm run test:payments         mock mode (AI_MOCK=true), no API call. Use this by default.
//   npm run test:payments:live    calls the real AI provider. Only when asked for a "live test".

import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const LIVE = process.argv.includes("--live");
// --reminders-only: just the reminder drafts (and the offline checks), no alert matching calls.
const REMINDERS_ONLY = process.argv.includes("--reminders-only");
process.env.AI_MOCK = LIVE ? "false" : "true";

const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));

async function main() {
  const { activeProvider } = await import("../lib/analyze");
  const { draftReminder, checkReminder } = await import("../lib/reminder");
  const { FILLER_PHRASE } = await import("../lib/filler");
  const { matchPayment, verifyMatch } = await import("../lib/match-payment");
  const { SAMPLE_ALERTS } = await import("../lib/ai/match-alert-mock");
  const { provider, model } = activeProvider();
  console.log(`${LIVE ? "LIVE" : "MOCK"} run. Provider: ${provider}  Model: ${model}\n`);

  const invoice = { number: "INV-0005", brand: "Ajo Circle", balance: 120000, dueOn: "2026-12-15" };
  const open = [
    { id: "ajo-circle", ...invoice },
    { id: "kwara-kicks", number: "INV-0004", brand: "Kwara Kicks", balance: 90000 },
  ];
  const rows: string[][] = [];
  let failed = 0;
  const row = (kind: string, id: string, ok: boolean, note: string) => {
    if (!ok) failed++;
    rows.push([kind, id, ok ? "PASS" : "FAIL", note]);
  };

  // Reminders: every stage, two tones each.
  for (const stage of ["upcoming", "due_today", "late_3", "late_7", "late_14"] as const) {
    for (const tone of ["friendly", "pidgin"] as const) {
      try {
        const { message } = await draftReminder({ stage, tone, invoice });
        const ok = message.includes("INV-0005") && message.includes("120,000") && !/—/.test(message) && message.split(/\s+/).length <= 90 && !FILLER_PHRASE.test(message);
        row("reminder", `${stage}/${tone}`, ok, message);
      } catch (err) {
        row("reminder", `${stage}/${tone}`, false, (err as Error).message);
      }
    }
  }

  // Alerts: the two samples plus formats a rule-based matcher can miss.
  const alerts = [
    { id: "sample match", text: SAMPLE_ALERTS.matching, expect: "INV-0005" },
    { id: "sample unmatched", text: SAMPLE_ALERTS.unmatched, expect: null },
    { id: "bank shorthand", text: "Acct:00**12 Amt:120,000.00 CR Desc:TRF FROM AJO CIRCLE LTD Bal:NGN 530,250.00", expect: "INV-0005" },
    { id: "debit", text: "Debit alert. Amount NGN 120,000.00 to Ajo Circle.", expect: null },
    { id: "partial", text: "CREDIT alert: NGN 60,000.00 from Ajo Circle, ref INV-0005", expect: null },
  ];
  for (const a of REMINDERS_ONLY ? [] : alerts) {
    try {
      const m = await matchPayment(a.text, open);
      const got = m.invoice?.number ?? null;
      // Mock mode is the strict rule-based matcher; the shorthand alert is a live-only case.
      const ok = got === a.expect || (!LIVE && a.id === "bank shorthand" && got === null);
      row("alert", a.id, ok, `${got ?? "no match"}. ${m.reason}`);
    } catch (err) {
      row("alert", a.id, false, (err as Error).message);
    }
  }

  // The "check the agent" steps, fed bad AI answers (offline, both modes).
  const req = { stage: "late_3" as const, tone: "friendly" as const, invoice };
  const fixed = checkReminder({ message: "Hi Ajo Circle — payment is late. [Your Name]" }, req);
  row("check", "reminder em dash + missing facts", !/—|\[/.test(fixed) && fixed.includes("INV-0005") && fixed.includes("₦120,000"), fixed);
  let threw = false;
  try { checkReminder({ message: "INV-0005 balance is ₦150,000." }, req); } catch { threw = true; }
  row("check", "reminder wrong amount rejected", threw, threw ? "rejected" : "accepted");
  const fillers = [
    "Hi Ajo Circle, I hope you're doing well! INV-0005 for ₦120,000 was due on 15 December.",
    "Hello Ajo Circle,\n\nHope this finds you well. Just checking in. INV-0005 (₦120,000) was due 15 December.",
    "Hi Ajo Circle! How are you doing? Trust your week is going great. INV-0005 for ₦120,000 is now late.",
    "Ajo Circle, I hope say una dey fine. Abeg INV-0005 for ₦120,000 don pass due date.",
  ];
  for (const [i, text] of fillers.entries()) {
    const out = checkReminder({ message: text }, req);
    row("check", `reminder filler opener ${i + 1}`, !FILLER_PHRASE.test(out) && out.includes("INV-0005") && /^\S/.test(out), out);
  }
  const fact = checkReminder({ message: "Just checking in on INV-0005: ₦120,000 was due 15 December." }, req);
  row("check", "filler clause with facts kept", fact.includes("₦120,000") && fact.includes("INV-0005"), fact);
  const wrongAmount = verifyMatch({ is_credit: true, amount: 42000, invoice_number: "INV-0005", reason: "" }, SAMPLE_ALERTS.matching, open);
  row("check", "match wrong amount rejected", wrongAmount.invoice === null, wrongAmount.reason);
  const unknownInv = verifyMatch({ is_credit: true, amount: 120000, invoice_number: "INV-9999", reason: "" }, SAMPLE_ALERTS.matching, open);
  row("check", "match unknown invoice rejected", unknownInv.invoice === null, unknownInv.reason);
  const notInText = verifyMatch({ is_credit: true, amount: 120000, invoice_number: "INV-0005", reason: "" }, "CREDIT NGN 12,000.00 Ajo Circle", open);
  row("check", "match amount not in alert rejected", notInText.invoice === null, notInText.reason);
  const good = verifyMatch({ is_credit: true, amount: 120000, invoice_number: "INV-0005", reason: "" }, "Amt:120,000.00 CR Desc:AJO CIRCLE", open);
  row("check", "match with evidence accepted", good.invoice?.number === "INV-0005", good.reason);

  const widths = [9, 34, 5];
  console.log(["Kind", "Case", "Ok", "Result"].map((h, i) => pad(h, widths[i] ?? 0)).join("  "));
  for (const r of rows) console.log(r.map((c, i) => (i < 3 ? pad(c, widths[i]) : c.replace(/\s+/g, " ").slice(0, 110))).join("  "));
  console.log(`\n${rows.length - failed}/${rows.length} passed`);
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
