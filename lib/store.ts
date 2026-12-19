// Browser-only storage for the demo (no Supabase yet).
// - User-saved deals live in localStorage and are merged with the sample deals.
// - The analysis being reviewed lives in sessionStorage between Deals and /deals/review.
// Every access is wrapped in try/catch: private mode or full storage must never crash the page.

import type { DealAnalysis } from "./analysis-types";
import type { SavedDraft } from "./draft-types";
import type { Channel, Deal, DealStatus, Deliverable } from "./sample-deals";

const DEALS_KEY = "dueflow.deals.v1";
const REVIEW_KEY = "dueflow.review.v1";
const JUST_ADDED_KEY = "dueflow.justAdded.v1";
const MOVED_KEY = "dueflow.moved.v1";
const ACCEPTED_KEY = "dueflow.accepted.v1";

function read<T>(storage: () => Storage, key: string): T | null {
  try {
    const raw = storage().getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: unknown): boolean {
  try {
    storage().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(storage: () => Storage, key: string) {
  try {
    storage().removeItem(key);
  } catch {
    // Nothing to do: storage is unavailable.
  }
}

const local = () => window.localStorage;
const session = () => window.sessionStorage;

// ---- Saved deals ----

export function loadUserDeals(): Deal[] {
  const deals = read<unknown>(local, DEALS_KEY);
  if (!Array.isArray(deals)) return [];
  return deals.filter(
    (d): d is Deal => !!d && typeof d === "object" && typeof d.id === "string" && typeof d.brand === "string"
  );
}

/** Adds a deal (newest first). Returns false if the browser wouldn't save it. */
export function saveUserDeal(deal: Deal): boolean {
  return write(local, DEALS_KEY, [deal, ...loadUserDeals().filter((d) => d.id !== deal.id)]);
}

/** Saves a changed deal. A deal already stored keeps its place; a new one goes first. */
export function upsertDeal(deal: Deal): boolean {
  const list = loadUserDeals();
  const at = list.findIndex((d) => d.id === deal.id);
  if (at === -1) list.unshift(deal);
  else list[at] = deal;
  return write(local, DEALS_KEY, list);
}

/**
 * New user deals first (newest first), then the sample deals. A sample deal that was changed
 * (accepted, ticked, invoiced) is stored as a copy and shown in its original place.
 */
export function mergeDeals(sample: Deal[], user: Deal[]): Deal[] {
  const sampleIds = new Set(sample.map((d) => d.id));
  const stored = new Map(user.map((d) => [d.id, d]));
  return [...user.filter((d) => !sampleIds.has(d.id)), ...sample.map((d) => stored.get(d.id) ?? d)];
}

/** Every deal: samples (with any stored changes) plus the user's own. */
export function getDeal(id: string, sample: Deal[]): Deal | null {
  return mergeDeals(sample, loadUserDeals()).find((d) => d.id === id) ?? null;
}

/**
 * Remembers a status change so the board can show the card in its old column first,
 * then animate it to the new one. Keeps the earliest status if it moves twice.
 */
export function markMoved(id: string, from: DealStatus) {
  const moved = read<Record<string, DealStatus>>(session, MOVED_KEY) ?? {};
  if (!moved[id]) moved[id] = from;
  write(session, MOVED_KEY, moved);
}

export function takeMoved(): Record<string, DealStatus> {
  const moved = read<Record<string, DealStatus>>(session, MOVED_KEY) ?? {};
  remove(session, MOVED_KEY);
  return moved;
}

/** Marks a deal as just saved so the Deals page can animate it in once. */
export function markJustAdded(id: string) {
  write(session, JUST_ADDED_KEY, id);
}

export function takeJustAdded(): string | null {
  const id = read<string>(session, JUST_ADDED_KEY);
  remove(session, JUST_ADDED_KEY);
  return id;
}

/** A deal that was just accepted, so the Deals page can say so once. */
export type AcceptedNote = { id: string; brand: string; whatsapp: string };

export function markAccepted(note: AcceptedNote) {
  write(session, ACCEPTED_KEY, note);
}

export function takeAccepted(): AcceptedNote | null {
  const note = read<AcceptedNote>(session, ACCEPTED_KEY);
  remove(session, ACCEPTED_KEY);
  return note && typeof note.id === "string" && typeof note.whatsapp === "string" ? note : null;
}

// ---- Analysis waiting for review ----

export type PendingReview = { message: string; analysis: DealAnalysis };

export function setPendingReview(review: PendingReview): boolean {
  return write(session, REVIEW_KEY, review);
}

export function getPendingReview(): PendingReview | null {
  const r = read<PendingReview>(session, REVIEW_KEY);
  return r && typeof r.message === "string" && r.analysis ? r : null;
}

export function clearPendingReview() {
  remove(session, REVIEW_KEY);
}

// ---- Turning an analysis into a deal ----

const CHANNELS: Record<DealAnalysis["channel_guess"], Channel> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  email: "Email",
  tiktok: "TikTok",
  x: "X",
  unknown: "Unknown",
};

/** Simple English plural for deliverable names: reel -> reels, story -> stories, box -> boxes. */
export function pluralize(word: string): string {
  if (/s$/i.test(word)) return word;
  if (/[^aeiou]y$/i.test(word)) return word.slice(0, -1) + "ies";
  if (/(x|z|ch|sh)$/i.test(word)) return word + "es";
  return word + "s";
}

/** { item: "story", quantity: 5 } -> "5 stories" */
export function deliverableLabel(d: DealAnalysis["deliverables"][number]): string {
  const item = d.item.trim();
  if (!d.quantity) return item;
  return `${d.quantity} ${d.quantity > 1 ? pluralize(item) : item}`;
}

export function dealFromAnalysis(
  a: DealAnalysis,
  deliverables: string[],
  message: string,
  today: string,
  draft?: SavedDraft | null,
  contact?: { whatsapp: string | null; email: string | null }
): Deal {
  const id = `deal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const tasks: Deliverable[] = deliverables.map((task) => ({ task, due: a.deadline_date, done: false }));
  return {
    id,
    brand: a.brand?.trim() || "Unnamed brand",
    channel: CHANNELS[a.channel_guess] ?? "Unknown",
    status: "new_offer",
    fee: a.fee_total,
    receivedOn: today,
    deliverables: tasks,
    payments: [],
    unclearTerms: a.risks.map((r) => ({ quote: r.quote, issue: r.title })),
    source: "user",
    upfrontAmount: a.upfront_amount,
    balanceAmount: a.balance_amount,
    brandWhatsApp: contact?.whatsapp ?? null,
    brandEmail: contact?.email ?? null,
    message,
    analysis: a,
    ...(draft ? { draft } : {}),
  };
}
