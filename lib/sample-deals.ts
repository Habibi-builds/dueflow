// Fictional brands and deals for the demo. No real people or companies.
// Contacts are made up: 0800 numbers (not a mobile range) and the reserved .example domain.
// Dates are set relative to today so the overdue deal is always 3 days late.

import type { DealAnalysis, Risk } from "./analysis-types";
import type { SavedDraft } from "./draft-types";
import type { PlanStep } from "./plan-types";
import { addDays } from "./dates";

export type DealStatus = "new_offer" | "active" | "invoiced" | "paid";

/** due is null when the brand gave no date. */
export type Deliverable = { task: string; due: string | null; done: boolean };
export type Payment = { amount: number; on: string };
/** quote is the exact line from the brand's message, when there is one. */
export type UnclearTerm = { quote?: string; issue: string };

export type Channel = "WhatsApp" | "Instagram" | "Email" | "TikTok" | "X" | "Unknown";

export type Deal = {
  id: string;
  brand: string;
  channel: Channel;
  status: DealStatus;
  /** null when the brand didn't state a fee. */
  fee: number | null;
  receivedOn: string;
  deliverables: Deliverable[];
  payments: Payment[];
  invoicedOn?: string;
  paymentDueOn?: string;
  unclearTerms: UnclearTerm[];
  upfrontAmount?: number | null;
  balanceAmount?: number | null;
  /** Full risk cards. Saved deals also have them in analysis.risks. */
  risks?: Risk[];
  /** Delivery timeline, made when the deal is accepted. */
  plan?: PlanStep[];
  acceptedOn?: string;
  /** WhatsApp number, normalised for wa.me (e.g. 2348000000001). */
  brandWhatsApp?: string | null;
  brandEmail?: string | null;
  /** Set on deals the user saved from the analyzer. */
  source?: "sample" | "user";
  message?: string;
  analysis?: DealAnalysis;
  /** The last reply drafted on the review page before saving. */
  draft?: SavedDraft;
};

export const SAMPLE_BRIEF =
  "Boss how far, we need 3 reels and 5 stories for our new product. Budget na 150k, we go pay 50k first, balance after campaign. Abeg we need am before Friday.";

const BLOOM_RISKS: Risk[] = [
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
];

export function getSampleDeals(today: string): Deal[] {
  const d = (n: number) => addDays(today, n);

  return [
    {
      id: "bloom-skincare",
      brandWhatsApp: "2348000000001",
      brandEmail: "partnerships@bloomskincare.example",
      brand: "Bloom Skincare",
      channel: "WhatsApp",
      status: "new_offer",
      fee: 150_000,
      receivedOn: d(0),
      deliverables: [
        { task: "3 reels", due: d(7), done: false },
        { task: "5 stories", due: d(7), done: false },
      ],
      payments: [],
      upfrontAmount: 50_000,
      balanceAmount: 100_000,
      message: "Hi, Bloom Skincare here. We need 3 reels and 5 stories for our new product. Budget na 150k, we go pay 50k first, balance after campaign. Abeg we need am before Friday.",
      risks: BLOOM_RISKS,
      unclearTerms: BLOOM_RISKS.map((r) => ({ quote: r.quote, issue: r.title })),
    },
    {
      id: "glow-lab",
      brandWhatsApp: "2348000000002",
      brandEmail: "partnerships@glowlab.example",
      upfrontAmount: 40_000,
      balanceAmount: 40_000,
      message: "Hi! Glow Lab would love 2 feed posts and 1 reel for our new serum. We can pay 80,000 naira, half upfront and half within 7 days of posting. Organic use only, 3 months.",
      brand: "Glow Lab",
      channel: "Instagram",
      status: "new_offer",
      fee: 80_000,
      receivedOn: d(-1),
      deliverables: [
        { task: "2 feed posts", due: d(10), done: false },
        { task: "1 reel", due: d(10), done: false },
      ],
      payments: [],
      unclearTerms: [],
    },
    {
      id: "pocket-plan",
      brandWhatsApp: "2348000000003",
      brandEmail: "marketing@pocketplan.example",
      upfrontAmount: 100_000,
      balanceAmount: 100_000,
      acceptedOn: d(-10),
      message: "Hello, Pocket Plan here. We'd like 1 YouTube integration and 2 reels about our savings app. 200k, half upfront and half within 7 days of the last post.",
      plan: [
        { id: "step-1", title: "Write idea", due: d(-8), done: true, doneOn: d(-8) },
        { id: "step-2", title: "Shoot and edit 1 YouTube integration, 2 reels", due: d(-3), done: true, doneOn: d(-3) },
        { id: "step-3", title: "Send draft for approval", due: d(-1), done: false },
        { id: "step-4", title: "Post", due: d(4), done: false, needsLink: true },
        { id: "step-5", title: "Send post links", due: d(4), done: false },
      ],
      brand: "Pocket Plan",
      channel: "Email",
      status: "active",
      fee: 200_000,
      receivedOn: d(-12),
      deliverables: [
        { task: "1 YouTube integration", due: d(2), done: false },
        { task: "2 reels", due: d(4), done: false },
      ],
      payments: [{ amount: 100_000, on: d(-6) }],
      unclearTerms: [],
    },
    {
      id: "kwara-kicks",
      brandWhatsApp: "2348000000004",
      brandEmail: "hello@kwarakicks.example",
      upfrontAmount: null,
      balanceAmount: 90_000,
      acceptedOn: d(-7),
      message: "Kwara Kicks wants 1 unboxing reel, 4 stories and 1 reel for 90k. Payment after we receive everything.",
      plan: [
        { id: "step-1", title: "Write idea", due: d(-6), done: true, doneOn: d(-6) },
        { id: "step-2", title: "Shoot and edit 1 unboxing reel, 4 stories, 1 reel", due: d(-3), done: true, doneOn: d(-3) },
        { id: "step-3", title: "Send draft for approval", due: d(-1), done: true, doneOn: d(-1) },
        { id: "step-4", title: "Post", due: d(5), done: false, needsLink: true },
        { id: "step-5", title: "Send post links", due: d(5), done: false },
      ],
      brand: "Kwara Kicks",
      channel: "Instagram",
      status: "active",
      fee: 90_000,
      receivedOn: d(-8),
      deliverables: [
        { task: "1 unboxing reel", due: d(-2), done: true },
        { task: "4 stories", due: d(1), done: false },
        { task: "1 reel", due: d(5), done: false },
      ],
      payments: [],
      unclearTerms: [],
    },
    {
      id: "ajo-circle",
      brandWhatsApp: "2348000000005",
      brandEmail: "team@ajocircle.example",
      upfrontAmount: null,
      balanceAmount: 120_000,
      message: "Hey, Ajo Circle wants 2 reels and 3 stories about our savings circles. 120k, paid within 2 weeks of your invoice.",
      brand: "Ajo Circle",
      channel: "WhatsApp",
      status: "invoiced",
      fee: 120_000,
      receivedOn: d(-30),
      deliverables: [
        { task: "2 reels", due: d(-20), done: true },
        { task: "3 stories", due: d(-18), done: true },
      ],
      payments: [],
      invoicedOn: d(-17),
      paymentDueOn: d(-3),
      unclearTerms: [],
    },
    {
      id: "tasty-bites-ilorin",
      brandWhatsApp: "2348000000006",
      brandEmail: "orders@tastybites.example",
      upfrontAmount: null,
      balanceAmount: 60_000,
      message: "Tasty Bites Ilorin here! 1 reel and 4 stories at our new branch. 60k, we pay within a week of your invoice.",
      brand: "Tasty Bites Ilorin",
      channel: "WhatsApp",
      status: "paid",
      fee: 60_000,
      receivedOn: d(-21),
      deliverables: [
        { task: "1 reel", due: d(-12), done: true },
        { task: "4 stories", due: d(-11), done: true },
      ],
      payments: [{ amount: 60_000, on: d(-4) }],
      invoicedOn: d(-9),
      paymentDueOn: d(-2),
      unclearTerms: [],
    },
  ];
}
