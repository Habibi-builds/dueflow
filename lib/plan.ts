// Delivery timeline: turns deliverables and a deadline into dated steps.
// Server only. Same provider switch, timeout, retries and error codes as analyze and draft.

import { activeProvider, type ProviderName } from "./analyze";
import { AnalyzeError, type AnalyzeErrorCode, withTimeoutAndRetry } from "./ai/errors";
import { callGemini } from "./ai/gemini";
import { MOCK_DELAY_MS } from "./ai/mock";
import { callOpenRouter } from "./ai/openrouter";
import { mockPlan } from "./ai/plan-mock";
import { PLAN_GEMINI_SCHEMA, PLAN_JSON_SCHEMA, planSystemPrompt, planUserMessage } from "./ai/plan-prompt";
import { parseModelJson, ShapeError } from "./ai/schema";
import { addDays } from "./dates";
import type { PlanRequest, PlanStep } from "./plan-types";

export const PLAN_MESSAGES: Record<AnalyzeErrorCode, string> = {
  timeout: "Making the timeline took too long. Try again.",
  busy: "The AI is busy right now. Try again in a minute.",
  quota: "Dueflow has used up its AI limit for now. Try again later.",
  failed: "Couldn't make a timeline right now. Try again.",
};

export const DEFAULT_DAYS_WITHOUT_DEADLINE = 7;
const isIso = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** Deadline used for planning: the deal's, or today + 7 days. A past deadline becomes today. */
export function planDeadline(deadline: string | null, today: string): string {
  if (!isIso(deadline)) return addDays(today, DEFAULT_DAYS_WITHOUT_DEADLINE);
  return deadline < today ? today : deadline;
}

/** Returns the cleaned request, or a short error to show. */
export function parsePlanRequest(body: unknown): PlanRequest | string {
  if (!body || typeof body !== "object") return "Send JSON with deliverables and deadline_date.";
  const b = body as Record<string, unknown>;
  const deliverables = (Array.isArray(b.deliverables) ? b.deliverables : [])
    .flatMap((d) => (typeof d === "string" && d.trim() ? [d.trim().slice(0, 80)] : []))
    .slice(0, 10);
  return { deliverables, deadline_date: isIso(b.deadline_date) ? b.deadline_date : null };
}

/**
 * The planner's "check the agent" step. Keeps up to 8 steps with real titles, clamps every date
 * to [today, deadline], sorts steps by date, removes em dashes, and makes sure there is exactly
 * one "Post" step (added on the deadline if missing). Fixes are logged.
 */
export function checkPlan(raw: unknown, today: string, deadline: string): PlanStep[] {
  const list = raw && typeof raw === "object" ? (raw as { steps?: unknown }).steps : null;
  if (!Array.isArray(list)) throw new ShapeError("Plan has no steps list.");
  const fixes: string[] = [];

  let lastGood = today;
  let steps = list
    .flatMap((s) => {
      if (!s || typeof s !== "object") return [];
      const { title, due } = s as Record<string, unknown>;
      if (typeof title !== "string" || !title.trim()) return [];
      const clean = title.replace(/\s*[—–]\s*/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
      if (clean !== title.trim()) fixes.push("cleaned a title");
      // An unreadable date takes the date of the step before it.
      if (!isIso(due)) fixes.push(`bad date for "${clean}"`);
      else lastGood = due;
      return [{ title: clean, due: isIso(due) ? due : lastGood }];
    })
    .slice(0, 8);
  if (steps.length === 0) throw new ShapeError("Plan has no usable steps.");

  steps = steps.map((s) => {
    if (s.due >= today && s.due <= deadline) return s;
    fixes.push(`moved "${s.title}" from ${s.due} into ${today}..${deadline}`);
    return { ...s, due: s.due < today ? today : deadline };
  });
  // Date order; steps on the same day keep the order they were given in.
  const sorted = steps.map((s, i) => ({ s, i })).sort((a, b) => a.s.due.localeCompare(b.s.due) || a.i - b.i);
  if (sorted.some((x, i) => x.i !== i)) fixes.push("put steps in date order");
  steps = sorted.map((x) => x.s);

  const postAt = steps.findIndex((s) => /^post\b/i.test(s.title));
  if (postAt === -1) {
    const linksAt = steps.findIndex((s) => /post links/i.test(s.title));
    steps.splice(linksAt === -1 ? steps.length : linksAt, 0, { title: "Post", due: deadline });
    fixes.push('added a missing "Post" step');
  }
  if (fixes.length) console.warn(`[plan] Fixed the timeline: ${fixes.join("; ")}.`);

  let postMarked = false;
  return steps.map((s, i) => {
    const isPost = !postMarked && /^post\b/i.test(s.title);
    if (isPost) postMarked = true;
    return { id: `step-${i + 1}`, title: s.title, due: s.due, done: false, ...(isPost ? { needsLink: true } : {}) };
  });
}

async function rawPlan(provider: ProviderName, req: PlanRequest, today: string, deadline: string): Promise<unknown> {
  if (provider === "mock") {
    await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));
    return mockPlan(req, today, deadline);
  }
  const system = planSystemPrompt(today, deadline);
  const user = planUserMessage(req);
  const text = await withTimeoutAndRetry(
    `plan:${provider}`,
    (signal) =>
      provider === "gemini"
        ? callGemini({ system, user, schema: PLAN_GEMINI_SCHEMA }, signal)
        : callOpenRouter({ system, user, schemaName: "delivery_plan", schema: PLAN_JSON_SCHEMA }, signal),
    PLAN_MESSAGES
  );
  return parseModelJson(text);
}

export async function makePlan(req: PlanRequest, today: string): Promise<{ steps: PlanStep[]; deadline: string; provider: ProviderName }> {
  const { provider } = activeProvider();
  const deadline = planDeadline(req.deadline_date, today);
  try {
    return { steps: checkPlan(await rawPlan(provider, req, today, deadline), today, deadline), deadline, provider };
  } catch (err) {
    if (err instanceof ShapeError) {
      console.error(`[plan] ${provider} returned the wrong shape: ${err.message}`);
      throw new AnalyzeError("failed", PLAN_MESSAGES.failed);
    }
    throw err;
  }
}
