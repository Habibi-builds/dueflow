// AI_MOCK=true: saved results for known messages, without calling any API.
// Results are hand-written fixtures, not model output. They still go through the same
// shape check and quote check as live results, so the rest of the pipeline is exercised.

import type { DealAnalysis } from "../analysis-types";
import { SAMPLE_BRIEF } from "../sample-deals";
import { TEST_BRIEFS } from "./briefs";

export const MOCK_DELAY_MS = 800;

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

function lastDayOfMonth(today: string): string {
  const [y, m] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

const base = {
  brand: null,
  contact_name: null,
  brand_phone: null,
  brand_email: null,
  channel_guess: "unknown",
  language: "english",
  deliverables: [],
  fee_total: null,
  upfront_amount: null,
  balance_amount: null,
  deadline_text: null,
  deadline_date: null,
  payment_terms_text: null,
  payment_due_date: null,
  usage_rights_text: null,
  revisions_text: null,
  risks: [],
  missing: [],
} satisfies Omit<DealAnalysis, "summary">;

const byBrief: Record<string, (today: string) => DealAnalysis> = {
  A: () => ({
    ...base,
    channel_guess: "whatsapp",
    language: "pidgin",
    deliverables: [
      { item: "reel", quantity: 3, platform: null },
      { item: "story", quantity: 5, platform: null },
    ],
    fee_total: 150000,
    upfront_amount: 50000,
    balance_amount: 100000,
    deadline_text: "before Friday",
    payment_terms_text: "50k first, balance after campaign",
    usage_rights_text: "We fit also use the videos run ads anytime.",
    risks: [
      {
        severity: "high",
        title: "Ads use has no end date",
        why: "They can run your videos as paid ads forever for the same ₦150,000.",
        quote: "We fit also use the videos run ads anytime.",
        suggestion: "Ads usage costs extra. Offer 3 months of ads for an added fee.",
      },
      {
        severity: "high",
        title: "No date for the balance",
        why: "\"After campaign\" can drag for months, and ₦100,000 is riding on it.",
        quote: "balance after campaign",
        suggestion: "Ask for the ₦100,000 balance within 7 days of posting.",
      },
    ],
    missing: ["Brand name", "Exact deadline date", "Revisions limit"],
    summary: "An unnamed brand wants 3 reels and 5 stories for ₦150,000, with ₦50,000 upfront.",
  }),
  B: () => ({
    ...base,
    brand: "Bloom Skincare",
    contact_name: "Amaka",
    channel_guess: "email",
    deliverables: [
      { item: "reel", quantity: 1, platform: "Instagram" },
      { item: "story", quantity: 3, platform: "Instagram" },
    ],
    fee_total: 120000,
    deadline_text: "Friday 20th Dec",
    payment_terms_text: "within 2 weeks after it goes live",
    risks: [
      {
        severity: "medium",
        title: "Nothing paid upfront",
        why: "You do all the work first and wait up to 2 weeks after posting for ₦120,000.",
        quote: "we pay within 2 weeks after it goes live",
        suggestion: "Ask for 50% before you post.",
      },
      {
        severity: "medium",
        title: "The date and day don't match",
        why: "20 December 2026 is a Sunday, not a Friday. Confirm which one they mean.",
        quote: "Please post by Friday 20th Dec.",
        suggestion: "Ask: do you mean Friday 18th or Sunday 20th?",
      },
    ],
    missing: ["Usage rights", "Revisions"],
    summary: "Bloom Skincare wants 1 Instagram reel and 3 stories for ₦120,000, paid 2 weeks after posting.",
  }),
  C: (today) => ({
    ...base,
    channel_guess: "x",
    deliverables: [
      { item: "tweet thread (6 tweets)", quantity: 1, platform: "X" },
      { item: "pinned post for a week", quantity: 1, platform: "X" },
    ],
    fee_total: 80000,
    deadline_text: "first draft Monday",
    payment_terms_text: "Payment end of month.",
    payment_due_date: lastDayOfMonth(today),
    revisions_text: "Can we see a first draft Monday?",
    risks: [
      {
        severity: "medium",
        title: "Nothing paid upfront",
        why: "All ₦80,000 comes at the end of the month, after the work.",
        quote: "Payment end of month.",
        suggestion: "Ask for half before you post the thread.",
      },
    ],
    missing: ["Brand name", "Usage rights", "Number of revisions"],
    summary: "A savings app wants a 6-tweet thread and a pinned post for a week, for ₦80,000 at month end.",
  }),
  D: () => ({
    ...base,
    risks: [
      {
        severity: "high",
        title: "No fee stated",
        why: "\"We'll pay you well\" is not a number. Don't start anything until there's a fee.",
        quote: "We'll pay you well, send your rate card.",
        suggestion: "Send your rate card and ask for their budget in naira.",
      },
      {
        severity: "medium",
        title: "No work described",
        why: "You can't price a job when you don't know what it is.",
        quote: "Can you do something for us?",
        suggestion: "Ask exactly what they want: how many posts, which platform, by when.",
      },
    ],
    missing: ["Brand name", "Fee", "Deliverables", "Deadline", "Payment terms", "Usage rights"],
    summary: "A brand wants to work with you on a launch but hasn't said what the work is or what it pays.",
  }),
  F: () => ({
    ...base,
    brand: "Glow Lab",
    contact_name: "Ada",
    brand_phone: "0800 000 0002",
    brand_email: "partnerships@glowlab.example",
    channel_guess: "whatsapp",
    deliverables: [{ item: "reel", quantity: 2, platform: "Instagram" }],
    fee_total: 100000,
    upfront_amount: 50000,
    balance_amount: 50000,
    deadline_text: "by 30 December",
    deadline_date: "2026-12-30",
    payment_terms_text: "half before you post and half on delivery",
    risks: [
      {
        severity: "medium",
        title: "\"Delivery\" isn't a date",
        why: "Half the fee, ₦50,000, depends on \"delivery\". Agree what counts as delivered and when they pay.",
        quote: "half on delivery",
        suggestion: "Ask for the balance within 7 days of posting.",
      },
    ],
    missing: ["Usage rights", "Revisions"],
    summary: "Glow Lab wants 2 Instagram reels for ₦100,000, half before posting, by 30 December.",
  }),
  E: () => ({
    ...base,
    brand: "Kwara Kicks",
    channel_guess: "email",
    deliverables: [{ item: "TikTok video (30 to 45 seconds)", quantity: 2, platform: "TikTok" }],
    fee_total: 200000,
    upfront_amount: 100000,
    balance_amount: 100000,
    deadline_text: "23 December 2026",
    deadline_date: "2026-12-23",
    payment_terms_text: "50% on signing, 50% within 7 days of posting.",
    usage_rights_text: "Usage: organic only, 3 months.",
    revisions_text: "Up to 2 rounds of revisions.",
    summary: "Kwara Kicks offers ₦200,000 for 2 TikTok videos, half upfront, due 23 December 2026.",
  }),
};

const fixtures: { text: string; result: (today: string) => DealAnalysis }[] = [
  ...TEST_BRIEFS.map((b) => ({ text: b.text, result: byBrief[b.id] })),
  {
    // The "Try a sample" text on the Deals page.
    text: SAMPLE_BRIEF,
    result: () => ({
      ...base,
      brand: "Zest Juice",
      channel_guess: "whatsapp",
      language: "pidgin",
      deliverables: [
        { item: "reel", quantity: 3, platform: null },
        { item: "story", quantity: 5, platform: null },
      ],
      fee_total: 150000,
      upfront_amount: 50000,
      balance_amount: 100000,
      deadline_text: "before Friday",
      payment_terms_text: "we go pay 50k first, balance after campaign",
      risks: [
        {
          severity: "high",
          title: "No date for the balance",
          why: "\"After campaign\" can drag for months, and ₦100,000 is riding on it.",
          quote: "balance after campaign",
          suggestion: "Ask for the ₦100,000 balance within 7 days of posting.",
        },
        {
          severity: "medium",
          title: "Which Friday?",
          why: "\"Before Friday\" could mean this week or next. Get an exact date.",
          quote: "Abeg we need am before Friday.",
          suggestion: "Ask them to confirm the exact posting date.",
        },
      ],
      missing: ["Usage rights", "Revisions limit"],
      summary: "Zest Juice wants 3 reels and 5 stories for ₦150,000, with ₦50,000 upfront.",
    }),
  },
];

export const PRACTICE_SUMMARY =
  "Practice mode: this is not a real analysis. Dueflow only has saved results for its sample messages, so nothing in this message was checked.";

/** True when mock mode has a saved result for this exact message. */
export function hasMockResult(message: string): boolean {
  return fixtures.some((f) => norm(f.text) === norm(message));
}

/** Saved result for a known message, or a practice placeholder that claims nothing about the text. */
export function mockAnalysis(message: string, today: string): DealAnalysis {
  const hit = fixtures.find((f) => norm(f.text) === norm(message));
  if (hit) return hit.result(today);
  return { ...base, summary: PRACTICE_SUMMARY };
}
