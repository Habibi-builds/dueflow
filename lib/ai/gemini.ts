// Gemini provider (fallback). Returns the model's raw JSON; checking happens in the caller.

import { ApiError, GoogleGenAI, ThinkingLevel, Type, type Schema } from "@google/genai";
import { ProviderError } from "./errors";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

const str = (description: string): Schema => ({ type: Type.STRING, nullable: true, description });
const naira = (description: string): Schema => ({ type: Type.NUMBER, nullable: true, description });

const FIELDS = [
  "brand", "contact_name", "brand_phone", "brand_email", "channel_guess", "language", "deliverables",
  "fee_total", "upfront_amount", "balance_amount",
  "deadline_text", "deadline_date", "payment_terms_text", "payment_due_date",
  "usage_rights_text", "revisions_text", "risks", "missing", "summary",
];

export const ANALYSIS_GEMINI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    brand: str("Brand or company name, as written. Null if not named."),
    contact_name: str("Name of the person writing. Null if not given."),
    brand_phone: str("A phone or WhatsApp number exactly as written in the message. Null if there is none."),
    brand_email: str("An email address exactly as written in the message. Null if there is none."),
    channel_guess: {
      type: Type.STRING,
      enum: ["whatsapp", "instagram", "email", "x", "tiktok", "unknown"],
      description: "Where this message most likely came from, judged by its style.",
    },
    language: { type: Type.STRING, enum: ["english", "pidgin", "mixed"] },
    deliverables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING, description: "e.g. reel, story, tweet thread, TikTok video" },
          quantity: { type: Type.INTEGER, nullable: true },
          platform: str("e.g. Instagram, TikTok, X. Null if not stated or obvious."),
        },
        required: ["item", "quantity", "platform"],
        propertyOrdering: ["item", "quantity", "platform"],
      },
    },
    fee_total: naira("Total fee in naira as a plain number. '150k' = 150000. Null if no amount is stated."),
    upfront_amount: naira("Amount paid before the work, in naira. Null if not stated."),
    balance_amount: naira("Amount paid after. May be fee_total minus upfront_amount when both are stated. Else null."),
    deadline_text: str("The deadline exactly as the brand put it."),
    deadline_date: str("Deadline as YYYY-MM-DD, only if it can be worked out without guessing. Else null."),
    payment_terms_text: str("Payment terms exactly as the brand put them."),
    payment_due_date: str("Final payment date as YYYY-MM-DD, only if it can be worked out without guessing. Else null."),
    usage_rights_text: str("What the brand says about using the content (ads, how long). Null if not mentioned."),
    revisions_text: str("What the brand says about revisions or drafts. Null if not mentioned."),
    risks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          severity: { type: Type.STRING, enum: ["high", "medium"] },
          title: { type: Type.STRING, description: "Short, plain. e.g. 'Ads use has no end date'" },
          why: { type: Type.STRING, description: "One or two plain sentences on why it matters to the creator." },
          quote: { type: Type.STRING, description: "Exact words copied from the message. No changes, no ellipsis." },
          suggestion: { type: Type.STRING, description: "What to ask or say back, in one short line." },
        },
        required: ["severity", "title", "why", "quote", "suggestion"],
        propertyOrdering: ["severity", "title", "why", "quote", "suggestion"],
      },
    },
    missing: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Key terms the message does not state at all, e.g. 'Fee', 'Payment date', 'Usage rights'.",
    },
    summary: { type: Type.STRING, description: "One plain sentence describing the deal." },
  },
  required: FIELDS,
  propertyOrdering: FIELDS,
};

export type GeminiRequest = { system: string; user: string; schema: Schema };

export async function callGemini(req: GeminiRequest, signal: AbortSignal): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new ProviderError(0, "GEMINI_API_KEY is not set. Add it to .env.local.", false);

  try {
    const response = await new GoogleGenAI({ apiKey }).models.generateContent({
      model: geminiModel(),
      contents: req.user,
      config: {
        abortSignal: signal,
        // Pulling terms out of a message needs little reasoning. Default thinking took 25s+ per call.
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: req.system,
        responseMimeType: "application/json",
        responseSchema: req.schema,
      },
    });
    return response.text ?? "";
  } catch (err) {
    if (err instanceof ApiError) throw new ProviderError(err.status, err.message);
    throw err;
  }
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}
