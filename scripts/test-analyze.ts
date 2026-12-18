// Reruns the deal analyzer against 5 sample briefs and prints a pass/fail table.
// Run: npm run test:analyze   (needs GEMINI_API_KEY in .env.local; calls the real Gemini API)

import { existsSync } from "node:fs";
import { analyzeDeal, type DealAnalysis } from "../lib/analyze";
import { todayInLagos } from "../lib/dates";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

type Brief = {
  id: string;
  text: string;
  fee: number | null;
  extra?: { label: string; check: (a: DealAnalysis) => boolean };
};

const BRIEFS: Brief[] = [
  {
    id: "A",
    fee: 150000,
    text: "Boss how far, we need you to run 3 reels and 5 stories for our new product. Our budget na 150k. We go pay you 50k first, balance after campaign. Abeg we need am before Friday. We fit also use the videos run ads anytime.",
    extra: {
      label: "high risk on ad usage",
      check: (a) =>
        a.risks.some(
          (r) => r.severity === "high" && /\bads?\b|advert|usage/i.test(`${r.title} ${r.why} ${r.quote}`)
        ),
    },
  },
  {
    id: "B",
    fee: 120000,
    text: "Hi Tobi, this is Amaka from Bloom Skincare. We'd love 1 Instagram reel + 3 stories for our new sunscreen launch. Budget is 120,000 naira, and we pay within 2 weeks after it goes live. Please post by Friday 20th Dec.",
  },
  {
    id: "C",
    fee: 80000,
    text: "Hey! Need a 6-tweet thread on our savings app plus 1 pinned post for a week. 80k. Payment end of month. Can we see a first draft Monday?",
  },
  {
    id: "D",
    fee: null,
    text: "Hi dear, love your content! We want to work with you on our launch. Can you do something for us? We'll pay you well, send your rate card.",
    extra: {
      label: "fee listed as missing",
      check: (a) => a.missing.some((m) => /fee|rate|budget|pay|amount|price/i.test(m)),
    },
  },
  {
    id: "E",
    fee: 200000,
    text: "Dear Tobi, Kwara Kicks would like to commission 2 TikTok videos (30 to 45 seconds) for N200,000 total. 50% on signing, 50% within 7 days of posting. Usage: organic only, 3 months. Up to 2 rounds of revisions. Deadline: 23 December 2026.",
    extra: { label: "no high risks", check: (a) => !a.risks.some((r) => r.severity === "high") },
  },
];

const mark = (ok: boolean) => (ok ? "PASS" : "FAIL");
const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));
const fmt = (n: number | null) => (n === null ? "null" : String(n));

async function main() {
  const today = todayInLagos();
  console.log(`Model: ${process.env.GEMINI_MODEL || "(default)"}  Today: ${today}\n`);

  const rows: string[][] = [];
  let failures = 0;

  for (const b of BRIEFS) {
    const started = Date.now();
    const secs = () => `${((Date.now() - started) / 1000).toFixed(1)}s`;
    try {
      const { analysis: a, dropped, model } = await analyzeDeal(b.text, today);
      if (b.id === "A") console.log(`Using ${model}\n`);

      const feeOk = a.fee_total === b.fee;
      const quotesOk = a.risks.every((r) => b.text.includes(r.quote));
      const extraOk = b.extra ? b.extra.check(a) : true;
      const ok = feeOk && quotesOk && extraOk;
      if (!ok) failures++;

      rows.push([
        b.id,
        `${mark(feeOk)} ${fmt(b.fee)} / ${fmt(a.fee_total)}`,
        `${mark(quotesOk)} ${a.risks.length} kept, ${dropped.length} dropped`,
        b.extra ? `${mark(extraOk)} ${b.extra.label}` : "-",
        `${a.risks.filter((r) => r.severity === "high").length}H ${a.risks.filter((r) => r.severity === "medium").length}M`,
        secs(),
        mark(ok),
      ]);

      console.log(`[${b.id}] ${a.summary}`);
      for (const r of a.risks) console.log(`     ${r.severity.toUpperCase()}: ${r.title}  "${r.quote}"`);
      if (a.missing.length) console.log(`     missing: ${a.missing.join(", ")}`);
    } catch (err) {
      failures++;
      rows.push([b.id, "ERROR", "-", "-", "-", secs(), "FAIL"]);
      console.log(`[${b.id}] ERROR: ${(err as Error).message}`);
    }
  }

  const head = ["Brief", "Fee (expected / got)", "Quotes in text", "Extra check", "Risks", "Time", "Result"];
  const widths = [5, 26, 26, 30, 7, 6, 6];
  const line = (cells: string[]) => "| " + cells.map((c, i) => pad(c, widths[i])).join(" | ") + " |";
  const rule = "|" + widths.map((w) => "-".repeat(w + 2)).join("|") + "|";

  console.log("\n" + line(head));
  console.log(rule);
  rows.forEach((r) => console.log(line(r)));
  console.log(`\n${BRIEFS.length - failures}/${BRIEFS.length} briefs passed`);

  process.exit(failures ? 1 : 0);
}

main();
