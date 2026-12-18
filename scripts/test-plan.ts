// Runs the delivery-timeline planner for 5 deadline cases and checks each plan. Prints a pass/fail table.
//
//   npm run test:plan         mock mode (AI_MOCK=true), no API call. Use this by default.
//   npm run test:plan:live    calls the real AI provider. Only when asked for a "live test".

import { existsSync } from "node:fs";
import { addDays } from "../lib/dates";
import { todayInLagos } from "../lib/dates";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const LIVE = process.argv.includes("--live");
process.env.AI_MOCK = LIVE ? "false" : "true";

const today = todayInLagos();
const CASES = [
  { id: "10 days", deliverables: ["3 reels", "5 stories"], deadline_date: addDays(today, 10), expect: addDays(today, 10) },
  { id: "tomorrow", deliverables: ["1 reel"], deadline_date: addDays(today, 1), expect: addDays(today, 1) },
  { id: "today", deliverables: ["4 stories"], deadline_date: today, expect: today },
  { id: "none", deliverables: ["2 TikTok videos"], deadline_date: null, expect: addDays(today, 7) },
  { id: "past", deliverables: ["1 YouTube integration"], deadline_date: addDays(today, -3), expect: today },
];
const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));

async function main() {
  const { makePlan } = await import("../lib/plan");
  const { activeProvider } = await import("../lib/analyze");
  const { provider, model } = activeProvider();
  console.log(`${LIVE ? "LIVE" : "MOCK"} run. Provider: ${provider}  Model: ${model}  Today: ${today}\n`);

  const rows: string[][] = [];
  let failures = 0;
  for (const c of CASES) {
    try {
      const { steps, deadline } = await makePlan({ deliverables: c.deliverables, deadline_date: c.deadline_date }, today);
      const inRange = steps.every((s) => s.due >= today && s.due <= deadline);
      const ordered = steps.every((s, i) => i === 0 || s.due >= steps[i - 1].due);
      const onePost = steps.filter((s) => s.needsLink).length === 1;
      const count = steps.length >= 3 && steps.length <= 8;
      const ok = deadline === c.expect && inRange && ordered && onePost && count;
      if (!ok) failures++;
      rows.push([c.id, deadline, `${steps.length}`, inRange && ordered ? "PASS" : "FAIL", onePost ? "PASS" : "FAIL", ok ? "PASS" : "FAIL"]);
      console.log(`[${c.id}] deadline ${deadline}`);
      steps.forEach((s) => console.log(`   ${s.due}  ${s.title}${s.needsLink ? "  (needs link)" : ""}`));
    } catch (err) {
      failures++;
      rows.push([c.id, "-", "-", "-", "-", "FAIL"]);
      console.log(`[${c.id}] ERROR: ${(err as Error).message}`);
    }
  }
  const head = ["Deadline", "Used", "Steps", "Dates", "Post", "Result"];
  const widths = [9, 10, 5, 5, 5, 6];
  const line = (r: string[]) => "| " + r.map((x, i) => pad(x, widths[i])).join(" | ") + " |";
  console.log("\n" + line(head));
  console.log("|" + widths.map((w) => "-".repeat(w + 2)).join("|") + "|");
  rows.forEach((r) => console.log(line(r)));
  console.log(`\n${rows.length - failures}/${rows.length} plans passed`);
  process.exit(failures ? 1 : 0);
}

main();
