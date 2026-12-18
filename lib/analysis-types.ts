// Shape of the deal analyzer's output. Types only, so client code can import it
// without pulling in the Gemini SDK.

export type Severity = "high" | "medium";

export type Risk = {
  severity: Severity;
  title: string;
  why: string;
  quote: string;
  suggestion: string;
};

export type DealAnalysis = {
  brand: string | null;
  contact_name: string | null;
  /** Phone number exactly as written in the message, if any. */
  brand_phone: string | null;
  brand_email: string | null;
  channel_guess: "whatsapp" | "instagram" | "email" | "x" | "tiktok" | "unknown";
  language: "english" | "pidgin" | "mixed";
  deliverables: { item: string; quantity: number | null; platform: string | null }[];
  fee_total: number | null;
  upfront_amount: number | null;
  balance_amount: number | null;
  deadline_text: string | null;
  deadline_date: string | null;
  payment_terms_text: string | null;
  payment_due_date: string | null;
  usage_rights_text: string | null;
  revisions_text: string | null;
  risks: Risk[];
  missing: string[];
  summary: string;
  /** Set only by mock mode for messages it has no saved result for. Nothing was actually read. */
  practice?: boolean;
};

export type DroppedRisk = { title: string; quote: string };
