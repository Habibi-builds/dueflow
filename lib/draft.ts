// Reply drafter: writes a reply to the brand in the creator's voice.
// Server only. Same provider switch, timeout, retries and error codes as lib/analyze.ts.

import type { Risk } from "./analysis-types";
import { activeProvider, type ProviderName } from "./analyze";
import { AnalyzeError, type AnalyzeErrorCode, withTimeoutAndRetry } from "./ai/errors";
import { DRAFT_GEMINI_SCHEMA, DRAFT_JSON_SCHEMA, draftSystemPrompt, draftUserMessage, MAX_DRAFT_WORDS } from "./ai/draft-prompt";
import { mockDraft } from "./ai/draft-mock";
import { callGemini } from "./ai/gemini";
import { MOCK_DELAY_MS } from "./ai/mock";
import { callOpenRouter } from "./ai/openrouter";
import { parseModelJson, ShapeError } from "./ai/schema";
import { DRAFT_KINDS, DRAFT_TONES, type DraftDeal, type DraftRequest, type DraftResult } from "./draft-types";

export const DRAFT_MESSAGES: Record<AnalyzeErrorCode, string> = {
  timeout: "Writing the reply took too long. Try again.",
  busy: "The AI is busy right now. Try again in a minute.",
  quota: "Dueflow has used up its AI limit for now. Try again later.",
  failed: "Couldn't write a reply right now. Try again.",
};

// ---- Request checking ----

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown, max = 300) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Returns the cleaned request, or a short error to show. */
export function parseDraftRequest(body: unknown): DraftRequest | string {
  if (!isObj(body)) return "Send JSON with kind, tone, deal, risks and missing.";
  const kind = DRAFT_KINDS.find((k) => k === body.kind);
  const tone = DRAFT_TONES.find((t) => t === body.tone);
  if (!kind) return `kind must be one of: ${DRAFT_KINDS.join(", ")}.`;
  if (!tone) return `tone must be one of: ${DRAFT_TONES.join(", ")}.`;
  if (!isObj(body.deal)) return "deal is missing.";
  const d = body.deal;

  const deal: DraftDeal = {
    brand: str(d.brand, 120),
    contact_name: str(d.contact_name, 120),
    deliverables: Array.isArray(d.deliverables) ? d.deliverables.flatMap((x) => (str(x, 120) ? [str(x, 120)!] : [])).slice(0, 12) : [],
    fee_total: num(d.fee_total),
    upfront_amount: num(d.upfront_amount),
    balance_amount: num(d.balance_amount),
    deadline_text: str(d.deadline_text),
    deadline_date: str(d.deadline_date, 10),
    payment_terms_text: str(d.payment_terms_text),
    usage_rights_text: str(d.usage_rights_text),
    revisions_text: str(d.revisions_text),
  };

  const risks: Risk[] = (Array.isArray(body.risks) ? body.risks : []).slice(0, 10).flatMap((r) => {
    if (!isObj(r) || !str(r.title)) return [];
    return [{
      severity: r.severity === "high" ? "high" : "medium",
      title: str(r.title, 160)!,
      why: str(r.why, 400) ?? "",
      quote: str(r.quote, 400) ?? "",
      suggestion: str(r.suggestion, 300) ?? "",
    }];
  });
  const missing = (Array.isArray(body.missing) ? body.missing : []).flatMap((m) => (str(m, 80) ? [str(m, 80)!] : [])).slice(0, 10);

  return { kind, tone, deal, risks, missing };
}

// ---- Checking the reply (the drafter's "check the agent" step) ----

/**
 * Cleans a reply and checks it against the rules:
 * em dashes and "hope this message finds you well" are removed, placeholders are removed,
 * addresses keep only titles of risks we actually sent (none for accept), long replies are logged.
 */
export function checkDraft(raw: unknown, req: DraftRequest): DraftResult {
  if (!isObj(raw) || typeof raw.message !== "string" || !raw.message.trim()) {
    throw new ShapeError("Reply has no message.");
  }
  let message = raw.message.trim();
  const fixes: string[] = [];

  if (/[—]/.test(message) || /\s–\s/.test(message)) {
    message = message.replace(/\s*—\s*/g, ", ").replace(/\s–\s/g, ", ");
    fixes.push("removed em dashes");
  }
  const opener = /[^.!?\n]*hope (this|my) (message|email|note) finds you well[^.!?\n]*[.!?]?\s*/gi;
  if (opener.test(message)) {
    message = message.replace(opener, "");
    fixes.push('removed "hope this message finds you well"');
  }
  if (/\[[^\]]*name[^\]]*\]/i.test(message)) {
    message = message.replace(/\s*\[[^\]]*name[^\]]*\]/gi, "");
    // A sign-off left on its own ("Best,") once the name is gone.
    message = message.replace(/\s*\b(best|regards|kind regards|warm regards|cheers|thanks|thank you)[,.]?\s*$/i, "");
    fixes.push("removed a name placeholder");
  }
  message = message.replace(/ ,/g, ",").replace(/,\s*,/g, ",").trim();
  if (!message) throw new ShapeError("Reply was empty after cleaning.");

  const words = message.split(/\s+/).length;
  if (words > MAX_DRAFT_WORDS) console.warn(`[draft] Reply is ${words} words (limit ${MAX_DRAFT_WORDS}).`);
  if (fixes.length) console.warn(`[draft] Cleaned reply: ${fixes.join(", ")}.`);

  let addresses: string[] = [];
  if (req.kind === "negotiate" && Array.isArray(raw.addresses)) {
    const known = new Map(req.risks.map((r) => [r.title.toLowerCase(), r.title]));
    const claimed = raw.addresses.filter((a): a is string => typeof a === "string");
    addresses = [...new Set(claimed.flatMap((a) => (known.has(a.trim().toLowerCase()) ? [known.get(a.trim().toLowerCase())!] : [])))];
    const unknown = claimed.filter((a) => !known.has(a.trim().toLowerCase()));
    if (unknown.length) console.warn(`[draft] Dropped addresses that match no risk: ${JSON.stringify(unknown)}`);
  }

  return { message, addresses };
}

// ---- Drafting ----

async function rawDraft(provider: ProviderName, req: DraftRequest): Promise<unknown> {
  if (provider === "mock") {
    await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));
    return mockDraft(req);
  }
  const system = draftSystemPrompt();
  const user = draftUserMessage(req);
  const text = await withTimeoutAndRetry(
    `draft:${provider}`,
    (signal) =>
      provider === "gemini"
        ? callGemini({ system, user, schema: DRAFT_GEMINI_SCHEMA }, signal)
        : callOpenRouter({ system, user, schemaName: "reply_draft", schema: DRAFT_JSON_SCHEMA }, signal),
    DRAFT_MESSAGES
  );
  return parseModelJson(text);
}

export async function draftReply(req: DraftRequest): Promise<DraftResult & { provider: ProviderName }> {
  const { provider } = activeProvider();
  try {
    return { ...checkDraft(await rawDraft(provider, req), req), provider };
  } catch (err) {
    if (err instanceof ShapeError) {
      console.error(`[draft] ${provider} returned the wrong shape: ${err.message}`);
      throw new AnalyzeError("failed", DRAFT_MESSAGES.failed);
    }
    throw err;
  }
}
