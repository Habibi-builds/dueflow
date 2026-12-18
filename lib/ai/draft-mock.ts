// AI_MOCK=true replies. Hand-written, not model output. Known deals (brief A and the
// "Try a sample" text) are recognised by their risk quotes; amounts come from the deal
// as edited, so changing the fee on the review page shows up in the draft.

import { formatDay } from "../dates";
import { formatNaira } from "../format";
import type { DraftDeal, DraftRequest, DraftResult, DraftTone } from "../draft-types";

export const PRACTICE_DRAFT =
  "Practice mode: this is not a real draft. Dueflow only has saved replies for its sample messages.";

const BRIEF_A_QUOTE = "We fit also use the videos run ads anytime.";
const SAMPLE_QUOTE = "Abeg we need am before Friday.";

type Terms = { work: string; Work: string; fee: string; upfront: string; balance: string };

function terms(deal: DraftDeal, fallback: { fee: number; upfront: number; balance: number }): Terms {
  const items = deal.deliverables.filter(Boolean);
  const work = items.length === 0 ? "the work" : items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  return {
    work,
    Work: work.charAt(0).toUpperCase() + work.slice(1),
    fee: formatNaira(deal.fee_total ?? fallback.fee),
    upfront: formatNaira(deal.upfront_amount ?? fallback.upfront),
    balance: formatNaira(deal.balance_amount ?? fallback.balance),
  };
}

const BRIEF_A: Record<DraftTone, (t: Terms) => string> = {
  professional: (t) =>
    `Hi, thanks for reaching out about this campaign. I'm happy to do ${t.work} for ${t.fee}, with ${t.upfront} upfront. Two things before we start: I'd like the ${t.balance} balance paid within 7 days of posting, and ad usage is a separate fee, which I can quote once you tell me how long you need it. Could you also confirm the exact posting date and how many revision rounds you expect?`,
  friendly: (t) =>
    `Hi! Thanks so much for thinking of me. ${t.Work} for ${t.fee} works, with ${t.upfront} upfront. Just two small things: can we do the ${t.balance} balance within 7 days of posting? And running the videos as ads is a separate fee, so tell me how long you'd want them and I'll send a quote. What date do you need them, and how many revisions should I plan for? Can't wait to start!`,
  firm: (t) =>
    `Hello, thanks for the offer. I can deliver ${t.work} for ${t.fee}, with ${t.upfront} upfront. The ${t.balance} balance should be paid within 7 days of posting, not after the campaign. Ad usage isn't included in this fee and is priced separately, depending on how long you need it. Please confirm the exact posting date and the number of revision rounds, and I'll start once we agree.`,
  pidgin: (t) =>
    `Hello boss, thank you for reaching out! I fit do ${t.work} for ${t.fee}, with ${t.upfront} first. Just two things: make we do the ${t.balance} balance within 7 days after I post. And if una wan run the videos as ads, na separate fee, tell me how long and I go send price. Abeg confirm the exact date and how many corrections una go need. Once we agree, I go start sharp sharp.`,
};

const SAMPLE: Record<DraftTone, (t: Terms) => string> = {
  professional: (t) =>
    `Hi, thanks for reaching out. I'm happy to do ${t.work} for ${t.fee}, with ${t.upfront} upfront. I'd like the ${t.balance} balance paid within 7 days of posting. Please also confirm the exact posting date, since "before Friday" could mean this week or next. Lastly, how long will you use the content, and how many revision rounds do you need? Ad usage would be a separate fee.`,
  friendly: (t) =>
    `Hi! Thanks for thinking of me. ${t.Work} for ${t.fee} sounds good, with ${t.upfront} upfront. Can we do the ${t.balance} balance within 7 days of posting? Also, which Friday do you mean, this one or next week? And how long will you use the videos? If it's for ads, that's a separate fee. Let me know how many revisions you need too!`,
  firm: (t) =>
    `Hello, thanks for the offer. I can do ${t.work} for ${t.fee}, with ${t.upfront} upfront. The ${t.balance} balance should be paid within 7 days of posting. Please give me an exact posting date, not just "before Friday". Also confirm how long you'll use the content, as ad usage is priced separately, and how many revision rounds you need. I'll start once we agree.`,
  pidgin: (t) =>
    `Hello boss, thank you! I fit do ${t.work} for ${t.fee}, with ${t.upfront} first. Make we do the ${t.balance} balance within 7 days after I post. Which Friday una mean, this one or next week? Abeg also tell me how long una go use the videos. If na for ads, e get separate fee. And how many corrections una go need? Once we agree, I go start.`,
};

const ACCEPT: Record<DraftTone, (t: Terms, by: string) => string> = {
  professional: (t, by) => `Hi, thanks for the offer. I'm happy to go ahead with ${t.work} for ${t.fee}${by}. Please send the brief and I'll get started.`,
  friendly: (t, by) => `Hi! Thanks so much for this. Happy to do ${t.work} for ${t.fee}${by}. Send over the brief and let's make it great!`,
  firm: (t, by) => `Hello, thank you. Confirmed: ${t.work} for ${t.fee}${by}. Send the brief when you're ready and I'll begin.`,
  pidgin: (t, by) => `Hello! Thank you for reaching out. I don gree: ${t.work} for ${t.fee}${by}. Send the brief make I start.`,
};

/** ", by Wed 23 Dec" or ", before Friday", or "" when there is no deadline. */
function deadlinePhrase(deal: DraftDeal): string {
  if (deal.deadline_date) return `, by ${formatDay(deal.deadline_date)}`;
  const text = deal.deadline_text?.trim();
  if (!text) return "";
  return /^(by|before|on|within|after|from|this|next)\b/i.test(text) ? `, ${text}` : `, by ${text}`;
}

export function mockDraft(req: DraftRequest): DraftResult {
  if (req.kind === "accept") {
    const t = terms(req.deal, { fee: 0, upfront: 0, balance: 0 });
    if (req.deal.fee_total === null) t.fee = "the agreed fee";
    const by = deadlinePhrase(req.deal);
    return { message: ACCEPT[req.tone](t, by), addresses: [] };
  }

  const quotes = req.risks.map((r) => r.quote);
  const set = quotes.includes(BRIEF_A_QUOTE) ? BRIEF_A : quotes.includes(SAMPLE_QUOTE) ? SAMPLE : null;
  if (!set) return { message: PRACTICE_DRAFT, addresses: [] };

  const t = terms(req.deal, { fee: 150000, upfront: 50000, balance: 100000 });
  return { message: set[req.tone](t), addresses: req.risks.map((r) => r.title) };
}
