// Delivery timeline types. Types only, safe for client code.

export type PlanStep = {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  due: string;
  done: boolean;
  doneOn?: string;
  /** The "Post" step: needs the live post link before it can be ticked. */
  needsLink?: boolean;
  link?: string;
};

export type PlanRequest = { deliverables: string[]; deadline_date: string | null };

/** What the AI (or mock) returns before checking: titles and dates only. */
export type RawPlanStep = { title: string; due: string };
