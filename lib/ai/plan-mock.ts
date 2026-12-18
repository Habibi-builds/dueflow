// AI_MOCK=true timeline: a fixed recipe worked back from the deadline. No API call.

import { addDays, daysBetween } from "../dates";
import type { PlanRequest, RawPlanStep } from "../plan-types";

export function mockPlan(req: PlanRequest, today: string, deadline: string): { steps: RawPlanStep[] } {
  const span = Math.max(0, daysBetween(today, deadline));
  const at = (fraction: number) => addDays(today, Math.floor(span * fraction));
  const work = req.deliverables.length ? req.deliverables.join(", ") : "the content";
  return {
    steps: [
      { title: "Write idea", due: at(0.15) },
      { title: `Shoot and edit ${work}`, due: at(0.45) },
      { title: "Send draft for approval", due: at(0.7) },
      { title: "Post", due: deadline },
      { title: "Send post links", due: deadline },
    ],
  };
}
