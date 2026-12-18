// Reply drafter types. Types and constants only, so client code can import them.

import type { Risk } from "./analysis-types";

export const DRAFT_KINDS = ["negotiate", "accept"] as const;
export const DRAFT_TONES = ["professional", "friendly", "firm", "pidgin"] as const;

export type DraftKind = (typeof DRAFT_KINDS)[number];
export type DraftTone = (typeof DRAFT_TONES)[number];

export const TONE_LABEL: Record<DraftTone, string> = {
  professional: "Professional",
  friendly: "Friendly",
  firm: "Firm",
  pidgin: "Pidgin",
};

/** The deal terms the reply is about, as the creator edited them on the review page. */
export type DraftDeal = {
  brand: string | null;
  contact_name: string | null;
  deliverables: string[];
  fee_total: number | null;
  upfront_amount: number | null;
  balance_amount: number | null;
  deadline_text: string | null;
  deadline_date: string | null;
  payment_terms_text: string | null;
  usage_rights_text: string | null;
  revisions_text: string | null;
};

export type DraftRequest = { kind: DraftKind; tone: DraftTone; deal: DraftDeal; risks: Risk[]; missing: string[] };

/** addresses: titles of the risks the reply raises. */
export type DraftResult = { message: string; addresses: string[] };

/** A draft kept with a saved deal. */
/** practice: true when the draft came from mock mode, not the AI. */
export type SavedDraft = DraftResult & { kind: DraftKind; tone: DraftTone; createdAt: string; practice?: boolean };
