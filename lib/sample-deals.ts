// Fictional brands and deals for the demo. No real people or companies.
// Contacts are made up: 0800 numbers (not a mobile range) and the reserved .example.com domain.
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
  /** Paystack test-mode payment link for the invoice, and the confirmation once Paystack says it's paid. */
  paystack?: PaystackInfo;
};

export type PaystackInfo = {
  reference: string;
  url: string;
  /** Naira asked for: the invoice balance when the link was made. */
  amount: number;
  createdOn: string;
  confirmedAt?: string;
  channel?: string;
};

export const SAMPLE_BRIEF =
  "Boss how far, na Zest Juice here. We need 3 reels and 5 stories for our new zobo drink. Budget na 150k, we go pay 50k first, balance after campaign. Abeg we need am before Friday.";

const KOLA_RISKS: Risk[] = [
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
];

type PastJob = {
  id: string;
  brand: string;
  channel: Channel;
  fee: number;
  tasks: string[];
  message: string;
  /** Days before today: brief received, work posted, invoice sent. */
  received: number;
  posted: number;
  invoiced: number;
  /** [days before today, amount]. Sums to the fee. */
  paid: [number, number][];
  /** Days from invoice to due date. 7 unless the brand said otherwise. */
  dueIn?: number;
  contact: number;
  email: string;
};

// Earlier jobs, all paid, spread over the last 3 months so the money chart has a history.
// Oldest first. Invoice numbers follow this order (INV-0001 to INV-0004), then Ajo Circle is INV-0005.
const PAST_JOBS: PastJob[] = [
  { id: "zobo-republic", brand: "Zobo Republic", channel: "Instagram", fee: 40_000, tasks: ["2 reels"], message: "Zobo Republic here. 2 reels showing our new chilled zobo, 40k, paid within a week of your invoice.", received: 92, posted: 87, invoiced: 86, paid: [[82, 40_000]], contact: 3, email: "hello@zoborepublic.example.com" },
  { id: "naija-fit-club", brand: "Naija Fit Club", channel: "WhatsApp", fee: 120_000, tasks: ["4 workout reels"], message: "Naija Fit Club here. We need 4 workout reels, 120k. 60k first, balance within 7 days of your invoice.", received: 66, posted: 49, invoiced: 48, paid: [[63, 60_000], [44, 60_000]], contact: 4, email: "coach@naijafitclub.example.com" },
  { id: "tasty-bites", brand: "Tasty Bites", channel: "WhatsApp", fee: 60_000, tasks: ["1 reel", "4 stories"], message: "Tasty Bites here! 1 reel and 4 stories at our new branch. 60k, we pay within a week of your invoice.", received: 42, posted: 32, invoiced: 31, paid: [[26, 60_000]], contact: 6, email: "orders@tastybites.example.com" },
  { id: "glow-lab-serum", brand: "Glow Lab", channel: "Email", fee: 150_000, tasks: ["1 YouTube video", "2 reels"], message: "Hi, Glow Lab here. 1 YouTube video and 2 reels for our new serum. 150k, paid within 2 weeks of your invoice.", received: 34, posted: 19, invoiced: 18, paid: [[5, 150_000]], dueIn: 14, contact: 7, email: "partnerships@glowlab.example.com" },
];

export const PAST_JOB_IDS = PAST_JOBS.map((j) => j.id);

function pastJob(j: PastJob, d: (n: number) => string): Deal {
  const upfront = j.paid.length > 1 ? j.paid[0][1] : null;
  return {
    id: j.id,
    brand: j.brand,
    channel: j.channel,
    status: "paid",
    fee: j.fee,
    receivedOn: d(-j.received),
    deliverables: j.tasks.map((task) => ({ task, due: d(-j.posted), done: true })),
    payments: j.paid.map(([days, amount]) => ({ amount, on: d(-days) })),
    invoicedOn: d(-j.invoiced),
    paymentDueOn: d(-j.invoiced + (j.dueIn ?? 7)),
    upfrontAmount: upfront,
    balanceAmount: j.fee - (upfront ?? 0),
    acceptedOn: d(-j.received + 1),
    brandWhatsApp: `23480000000${String(j.contact).padStart(2, "0")}`,
    brandEmail: j.email,
    message: j.message,
    unclearTerms: [],
  };
}

export function getSampleDeals(today: string): Deal[] {
  const d = (n: number) => addDays(today, n);

  return [
    {
      id: "kola-kitchen",
      brandWhatsApp: "2348000000001",
      brandEmail: "hello@kolakitchen.example.com",
      brand: "Kola Kitchen",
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
      message: "Boss how far, na Kola Kitchen here. We need 3 reels and 5 stories for our new jollof bowl, everything within one week. Budget na 150k, we go pay 50k first, balance after campaign. We fit also use the videos run ads anytime.",
      risks: KOLA_RISKS,
      unclearTerms: KOLA_RISKS.map((r) => ({ quote: r.quote, issue: r.title })),
    },
    {
      id: "lumi-hair",
      brandWhatsApp: "2348000000002",
      brandEmail: "hello@lumihair.example.com",
      upfrontAmount: null,
      balanceAmount: 90_000,
      acceptedOn: d(-6),
      message: "Hi, Lumi Hair here. We'd love 2 reels for our new wig line. 90k, paid within a week of your invoice. Organic use only, 3 months.",
      plan: [
        { id: "step-1", title: "Write idea", due: d(-4), done: true, doneOn: d(-4) },
        { id: "step-2", title: "Shoot and edit 2 reels", due: d(-1), done: true, doneOn: d(-1) },
        { id: "step-3", title: "Send draft for approval", due: d(2), done: false },
        { id: "step-4", title: "Post", due: d(5), done: false, needsLink: true },
        { id: "step-5", title: "Send post links", due: d(5), done: false },
      ],
      brand: "Lumi Hair",
      channel: "Instagram",
      status: "active",
      fee: 90_000,
      receivedOn: d(-7),
      deliverables: [{ task: "2 reels", due: d(5), done: false }],
      payments: [],
      unclearTerms: [],
    },
    {
      id: "ajo-circle",
      brandWhatsApp: "2348000000005",
      brandEmail: "team@ajocircle.example.com",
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
    // Most recent first.
    ...PAST_JOBS.map((j) => pastJob(j, d)).reverse(),
  ];
}
