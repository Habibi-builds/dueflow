// Runs the reply drafter for brief A and the "Try a sample" text, in all 4 tones plus accept,
// and checks each reply against the drafting rules. Prints a pass/fail table.
//
//   npm run test:draft         mock mode (AI_MOCK=true), no API call. Use this by default.
//   npm run test:draft:live    calls the real AI provider. Only when asked for a "live test".

import { existsSync } from "node:fs";
import { TEST_BRIEFS } from "../lib/ai/briefs";
import { mockAnalysis } from "../lib/ai/mock";
import type { DealAnalysis } from "../lib/analysis-types";
import { todayInLagos } from "../lib/dates";
import { DRAFT_TONES, type DraftKind, type DraftRequest, type DraftTone } from "../lib/draft-types";
import { SAMPLE_BRIEF } from "../lib/sample-deals";
import { deliverableLabel } from "../lib/store";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const LIVE = process.argv.includes("--live");
process.env.AI_MOCK = LIVE ? "false" : "true";

const today = todayInLagos();
// The analyses come from the saved fixtures in both modes, so the drafter is what's under test.
const DEALS: { id: string; analysis: DealAnalysis }[] = [
  { id: "A", analysis: mockAnalysis(TEST_BRIEFS[0].text, today) },
  { id: "Sample", analysis: mockAnalysis(SAMPLE_BRIEF, today) },
];

function request(a: DealAnalysis, kind: DraftKind, tone: DraftTone): DraftRequest {
  return {
    kind,
    tone,
    deal: {
      brand: a.brand, contact_name: a.contact_name, deliverables: a.deliverables.map(deliverableLabel),
      fee_total: a.fee_total, upfront_amount: a.upfront_amount, balance_amount: a.balance_amount,
      deadline_text: a.deadline_text, deadline_date: a.deadline_date, payment_terms_text: a.payment_terms_text,
      usage_rights_text: a.usage_rights_text, revisions_text: a.revisions_text,
    },
    risks: a.risks,
    missing: a.missing,
  };
}

const BANNED = /\b(clause|liability|indemnif\w*|breach|hereby|pursuant)\b/i;
const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));

async function main() {
  const { draftReply, checkDraft } = await import("../lib/draft");
  const { FILLER_PHRASE } = await import("../lib/filler");
  const { activeProvider } = await import("../lib/analyze");
  const { provider, model } = activeProvider();
  console.log(`${LIVE ? "LIVE" : "MOCK"} run. Provider: ${provider}  Model: ${model}\n`);

  const rows: string[][] = [];
  let failures = 0;

  for (const { id, analysis } of DEALS) {
    const cases: [DraftKind, DraftTone][] = [...DRAFT_TONES.map((t) => ["negotiate", t] as [DraftKind, DraftTone]), ["accept", "friendly"]];
    for (const [kind, tone] of cases) {
      const req = request(analysis, kind, tone);
      try {
        const r = await draftReply(req);
        const words = r.message.split(/\s+/).length;
        const checks = {
          words: words < 90,
          noDash: !/—/.test(r.message),
          clean: !BANNED.test(r.message) && !FILLER_PHRASE.test(r.message),
          fee: r.message.includes("₦150,000"),
          addresses:
            kind === "accept"
              ? r.addresses.length === 0 && !r.message.includes("?")
              : r.addresses.length > 0 && r.addresses.every((t) => req.risks.some((x) => x.title === t)),
        };
        const ok = Object.values(checks).every(Boolean);
        if (!ok) failures++;
        rows.push([id, kind, tone, `${words}`, checks.noDash && checks.clean ? "PASS" : "FAIL", checks.fee ? "PASS" : "FAIL", `${checks.addresses ? "PASS" : "FAIL"} ${r.addresses.length}`, ok ? "PASS" : "FAIL"]);
        console.log(`[${id} ${kind}/${tone}] ${r.message}\n`);
      } catch (err) {
        failures++;
        rows.push([id, kind, tone, "-", "-", "-", "-", "FAIL"]);
        console.log(`[${id} ${kind}/${tone}] ERROR: ${(err as Error).message}\n`);
      }
    }
  }

  const head = ["Deal", "Kind", "Tone", "Words", "Rules", "Fee", "Addresses", "Result"];
  const widths = [6, 9, 12, 5, 5, 4, 9, 6];
  const line = (c: string[]) => "| " + c.map((x, i) => pad(x, widths[i])).join(" | ") + " |";
  console.log(line(head));
  console.log("|" + widths.map((w) => "-".repeat(w + 2)).join("|") + "|");
  rows.forEach((r) => console.log(line(r)));
  console.log(`\n${rows.length - failures}/${rows.length} drafts passed`);

  // The check step, fed replies that open with filler (offline, both modes).
  const req = request(DEALS[0].analysis, "accept", "friendly");
  const fillers = [
    "Hi Bloom Skincare, I hope you're doing well! Thanks for the offer, I'm happy to do 3 reels and 5 stories for ₦150,000.",
    "Hello! Hope this message finds you well. Just checking in. Confirming 3 reels and 5 stories for ₦150,000.",
    "How far! Hope say una dey fine. I go do the 3 reels and 5 stories for ₦150,000.",
  ];
  let fillerFails = 0;
  for (const text of fillers) {
    const out = checkDraft({ message: text, addresses: [] }, req).message;
    const ok = !FILLER_PHRASE.test(out) && out.includes("₦150,000") && /^[A-Z]/.test(out);
    if (!ok) fillerFails++;
    console.log(`${ok ? "PASS" : "FAIL"}  filler removed: ${out}`);
  }
  failures += fillerFails;
  process.exit(failures ? 1 : 0);
}

main();
