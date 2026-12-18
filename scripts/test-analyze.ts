// Runs the deal analyzer against the 5 test briefs and prints a pass/fail table.
//
//   npm run test:analyze         mock mode (AI_MOCK=true), no API call. Use this by default.
//   npm run test:analyze:live    calls the real AI provider. Only when asked for a "live test".

import { existsSync } from "node:fs";
import type { DealAnalysis } from "../lib/analysis-types";
import { TEST_BRIEFS } from "../lib/ai/briefs";
import { normalizeWhatsApp } from "../lib/contact";
import { todayInLagos } from "../lib/dates";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const LIVE = process.argv.includes("--live");
// Set before importing the analyzer, so nothing can call a live API by accident.
process.env.AI_MOCK = LIVE ? "false" : "true";

type Extra = { label: string; check: (a: DealAnalysis) => boolean };

const EXTRA: Partial<Record<string, Extra>> = {
  A: {
    label: "high risk on ad usage",
    check: (a) => a.risks.some((r) => r.severity === "high" && /\bads?\b|advert|usage/i.test(`${r.title} ${r.why} ${r.quote}`)),
  },
  D: { label: "fee listed as missing", check: (a) => a.missing.some((m) => /fee|rate|budget|pay|amount|price/i.test(m)) },
  E: { label: "no high risks", check: (a) => !a.risks.some((r) => r.severity === "high") },
  F: {
    label: "phone + email extracted",
    check: (a) => normalizeWhatsApp(a.brand_phone ?? "").ok && a.brand_email === "partnerships@glowlab.example",
  },
};

const mark = (ok: boolean) => (ok ? "PASS" : "FAIL");
const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));
const fmt = (n: number | null) => (n === null ? "null" : String(n));

async function main() {
  const { analyzeDeal, activeProvider } = await import("../lib/analyze");
  const today = todayInLagos();
  const { provider, model } = activeProvider();
  console.log(`${LIVE ? "LIVE" : "MOCK"} run. Provider: ${provider}  Model: ${model}  Today: ${today}\n`);

  const rows: string[][] = [];
  let failures = 0;

  for (const b of TEST_BRIEFS) {
    const extra = EXTRA[b.id];
    const started = Date.now();
    const secs = () => `${((Date.now() - started) / 1000).toFixed(1)}s`;
    try {
      const { analysis: a, dropped } = await analyzeDeal(b.text, today);

      const feeOk = a.fee_total === b.fee;
      const quotesOk = a.risks.every((r) => b.text.includes(r.quote));
      const extraOk = extra ? extra.check(a) : true;
      const ok = feeOk && quotesOk && extraOk;
      if (!ok) failures++;

      rows.push([
        b.id,
        `${mark(feeOk)} ${fmt(b.fee)} / ${fmt(a.fee_total)}`,
        `${mark(quotesOk)} ${a.risks.length} kept, ${dropped.length} dropped`,
        extra ? `${mark(extraOk)} ${extra.label}` : "-",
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
  console.log(`\n${TEST_BRIEFS.length - failures}/${TEST_BRIEFS.length} briefs passed`);

  process.exit(failures ? 1 : 0);
}

main();
