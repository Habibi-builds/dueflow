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
  contact: number;
  email: string;
};

// Earlier jobs, all paid, spread over the last 3 months so the money chart has a history.
const PAST_JOBS: PastJob[] = [
  { id: "zobo-republic", brand: "Zobo Republic", channel: "Instagram", fee: 45_000, tasks: ["2 reels"], message: "Zobo Republic here. 2 reels showing our new chilled zobo, 45k, paid within a week of invoice.", received: 95, posted: 90, invoiced: 89, paid: [[84, 45_000]], contact: 7, email: "hello@zoborepublic.example" },
  { id: "thrift-hub-lagos", brand: "Thrift Hub Lagos", channel: "TikTok", fee: 35_000, tasks: ["1 TikTok haul", "3 stories"], message: "Hi! Thrift Hub Lagos. 1 TikTok haul video and 3 stories, 35k. We pay once it's live.", received: 83, posted: 79, invoiced: 79, paid: [[77, 35_000]], contact: 8, email: "team@thrifthub.example" },
  { id: "chop-box-abuja", brand: "Chop Box Abuja", channel: "Email", fee: 180_000, tasks: ["1 YouTube integration", "2 reels"], message: "Good afternoon. Chop Box Abuja would like 1 YouTube integration and 2 reels for our meal boxes. 180k, half upfront, half within 7 days of posting.", received: 75, posted: 62, invoiced: 62, paid: [[70, 90_000], [57, 90_000]], contact: 9, email: "marketing@chopbox.example" },
  { id: "mama-put-express", brand: "Mama Put Express", channel: "WhatsApp", fee: 50_000, tasks: ["1 food review reel"], message: "Boss, Mama Put Express. 1 food review reel for our delivery app, 50k. We go pay after you post.", received: 60, posted: 54, invoiced: 54, paid: [[49, 50_000]], contact: 10, email: "orders@mamaputexpress.example" },
  { id: "adire-lane", brand: "Adire Lane", channel: "Instagram", fee: 90_000, tasks: ["1 lookbook reel", "5 stories"], message: "Adire Lane here. 1 lookbook reel and 5 stories for our new collection. 90k, paid within 10 days of invoice.", received: 52, posted: 45, invoiced: 44, paid: [[38, 90_000]], contact: 11, email: "studio@adirelane.example" },
  { id: "naija-fit-club", brand: "Naija Fit Club", channel: "WhatsApp", fee: 120_000, tasks: ["4 workout reels"], message: "Naija Fit Club. We need 4 workout reels for January signups, 120k. 60k first, balance when the last one posts.", received: 48, posted: 32, invoiced: 32, paid: [[45, 60_000], [29, 60_000]], contact: 12, email: "coach@naijafit.example" },
  { id: "suya-spot-ilorin", brand: "Suya Spot Ilorin", channel: "WhatsApp", fee: 30_000, tasks: ["1 reel", "3 stories"], message: "Suya Spot Ilorin here. Come cover our Friday night opening, 1 reel and 3 stories. 30k.", received: 30, posted: 26, invoiced: 26, paid: [[24, 30_000]], contact: 13, email: "hello@suyaspot.example" },
  { id: "paystride", brand: "Paystride", channel: "Email", fee: 150_000, tasks: ["1 YouTube integration", "2 X posts"], message: "Hi, Paystride here. 1 YouTube integration and 2 X posts about our transfer app. 150k, net 7 from invoice.", received: 34, posted: 21, invoiced: 21, paid: [[16, 150_000]], contact: 14, email: "creators@paystride.example" },
  { id: "kola-and-co", brand: "Kola & Co", channel: "Instagram", fee: 65_000, tasks: ["2 feed posts", "1 reel"], message: "Kola & Co. 2 feed posts and 1 reel for our gift boxes, 65k within a week of posting.", received: 22, posted: 15, invoiced: 15, paid: [[10, 65_000]], contact: 15, email: "gifts@kolaandco.example" },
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
    paymentDueOn: d(-j.invoiced + 7),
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
    ...PAST_JOBS.map((j) => pastJob(j, d)),
  ];
}
