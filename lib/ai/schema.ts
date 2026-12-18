// Provider-neutral JSON Schema for the analysis (used by OpenRouter's strict json_schema mode),
// plus a shape check that every provider's output goes through before we trust it.

import type { DealAnalysis, Risk } from "../analysis-types";

const nullable = (type: "string" | "number" | "integer", description: string) => ({ type: [type, "null"], description });

const FIELDS = [
  "brand", "contact_name", "brand_phone", "brand_email", "channel_guess", "language", "deliverables",
  "fee_total", "upfront_amount", "balance_amount",
  "deadline_text", "deadline_date", "payment_terms_text", "payment_due_date",
  "usage_rights_text", "revisions_text", "risks", "missing", "summary",
] as const;

const CHANNELS = ["whatsapp", "instagram", "email", "x", "tiktok", "unknown"] as const;
const LANGUAGES = ["english", "pidgin", "mixed"] as const;

/** Strict-mode friendly: every property required, no extra properties, nulls via type arrays. */
export const ANALYSIS_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [...FIELDS],
  properties: {
    brand: nullable("string", "Brand or company name, as written. Null if not named."),
    contact_name: nullable("string", "Name of the person writing. Null if not given."),
    brand_phone: nullable("string", "A phone or WhatsApp number exactly as written in the message. Null if there is none."),
    brand_email: nullable("string", "An email address exactly as written in the message. Null if there is none."),
    channel_guess: { type: "string", enum: [...CHANNELS], description: "Where this message most likely came from, judged by its style." },
    language: { type: "string", enum: [...LANGUAGES] },
    deliverables: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["item", "quantity", "platform"],
        properties: {
          item: { type: "string", description: "e.g. reel, story, tweet thread, TikTok video" },
          quantity: nullable("integer", "How many. Null if not stated."),
          platform: nullable("string", "e.g. Instagram, TikTok, X. Null if not stated or obvious."),
        },
      },
    },
    fee_total: nullable("number", "Total fee in naira as a plain number. '150k' = 150000. Null if no amount is stated."),
    upfront_amount: nullable("number", "Amount paid before the work, in naira. Null if not stated."),
    balance_amount: nullable("number", "Amount paid after. May be fee_total minus upfront_amount when both are stated. Else null."),
    deadline_text: nullable("string", "The deadline exactly as the brand put it."),
    deadline_date: nullable("string", "Deadline as YYYY-MM-DD, only if it can be worked out without guessing. Else null."),
    payment_terms_text: nullable("string", "Payment terms exactly as the brand put them."),
    payment_due_date: nullable("string", "Final payment date as YYYY-MM-DD, only if it can be worked out without guessing. Else null."),
    usage_rights_text: nullable("string", "What the brand says about using the content (ads, how long). Null if not mentioned."),
    revisions_text: nullable("string", "What the brand says about revisions or drafts. Null if not mentioned."),
    risks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "title", "why", "quote", "suggestion"],
        properties: {
          severity: { type: "string", enum: ["high", "medium"] },
          title: { type: "string", description: "Short, plain. e.g. 'Ads use has no end date'" },
          why: { type: "string", description: "One or two plain sentences on why it matters to the creator." },
          quote: { type: "string", description: "Exact words copied from the message. No changes, no ellipsis." },
          suggestion: { type: "string", description: "What to ask or say back, in one short line." },
        },
      },
    },
    missing: {
      type: "array",
      items: { type: "string" },
      description: "Key terms the message does not state at all, e.g. 'Fee', 'Payment date', 'Usage rights'.",
    },
    summary: { type: "string", description: "One plain sentence describing the deal." },
  },
} as const;

export class ShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShapeError";
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

function text(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

/** Numbers, or numeric strings like "150000" / "150,000". Anything else is null. */
function amount(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\s*[\d,]+(\.\d+)?\s*$/.test(v)) return Number(v.replace(/,/g, ""));
  return null;
}

function email(v: unknown): string | null {
  const s = text(v);
  return s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
}

function isoDate(v: unknown): string | null {
  const s = text(v);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null;
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v.toLowerCase()) ? (v.toLowerCase() as T) : fallback;
}

/**
 * Checks raw model output has the analysis shape and cleans it.
 * Throws ShapeError when the core is unusable (not an object, lists missing, no summary).
 * Small slips are repaired: unknown enums fall back, bad numbers and dates become null,
 * risks without a title or quote are dropped.
 */
export function validateAnalysis(raw: unknown): DealAnalysis {
  if (!isObj(raw)) throw new ShapeError("Output is not a JSON object.");
  for (const key of ["deliverables", "risks", "missing"] as const) {
    if (!Array.isArray(raw[key])) throw new ShapeError(`"${key}" is not a list.`);
  }
  const summary = text(raw.summary);
  if (!summary) throw new ShapeError('"summary" is missing.');

  const deliverables = (raw.deliverables as unknown[]).flatMap((d) => {
    if (!isObj(d) || !text(d.item)) return [];
    const q = amount(d.quantity);
    return [{ item: text(d.item)!, quantity: q !== null && Number.isInteger(q) && q > 0 ? q : null, platform: text(d.platform) }];
  });

  const risks: Risk[] = (raw.risks as unknown[]).flatMap((r) => {
    if (!isObj(r) || !text(r.title) || !text(r.quote)) return [];
    return [{
      severity: String(r.severity).trim().toLowerCase() === "high" ? "high" : "medium",
      title: text(r.title)!,
      why: text(r.why) ?? "",
      quote: String(r.quote),
      suggestion: text(r.suggestion) ?? "",
    }];
  });

  return {
    brand: text(raw.brand),
    contact_name: text(raw.contact_name),
    brand_phone: text(raw.brand_phone),
    brand_email: email(raw.brand_email),
    channel_guess: oneOf(raw.channel_guess, CHANNELS, "unknown"),
    language: oneOf(raw.language, LANGUAGES, "english"),
    deliverables,
    fee_total: amount(raw.fee_total),
    upfront_amount: amount(raw.upfront_amount),
    balance_amount: amount(raw.balance_amount),
    deadline_text: text(raw.deadline_text),
    deadline_date: isoDate(raw.deadline_date),
    payment_terms_text: text(raw.payment_terms_text),
    payment_due_date: isoDate(raw.payment_due_date),
    usage_rights_text: text(raw.usage_rights_text),
    revisions_text: text(raw.revisions_text),
    risks,
    missing: (raw.missing as unknown[]).flatMap((m) => (text(m) ? [text(m)!] : [])),
    summary,
  };
}

/** Parses model text as JSON, tolerating ```json fences around it. */
export function parseModelJson(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new ShapeError(`Not valid JSON: ${raw.slice(0, 200)}`);
  }
}
