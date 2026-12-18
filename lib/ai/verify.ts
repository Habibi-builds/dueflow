import type { DealAnalysis, DroppedRisk, Risk } from "../analysis-types";

/**
 * Same idea for contact details: a phone number must appear in the message (comparing digits only),
 * and an email must appear as written (ignoring case). Anything else is cleared and logged.
 */
export function verifyContact(analysis: DealAnalysis, message: string): DealAnalysis {
  const out = { ...analysis };
  const digits = (s: string) => s.replace(/\D/g, "");
  if (out.brand_phone && (digits(out.brand_phone).length < 7 || !digits(message).includes(digits(out.brand_phone)))) {
    console.warn(`[analyze] Dropped brand_phone not found in message: "${out.brand_phone}"`);
    out.brand_phone = null;
  }
  if (out.brand_email && !message.toLowerCase().includes(out.brand_email.toLowerCase())) {
    console.warn(`[analyze] Dropped brand_email not found in message: "${out.brand_email}"`);
    out.brand_email = null;
  }
  return out;
}

/** Collapses whitespace and straightens curly quotes, for forgiving matching. */
function escapeForLooseMatch(quote: string): RegExp {
  const pattern = quote
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/['‘’]/g, "['‘’]")
        .replace(/["“”]/g, '["“”]')
    )
    .join("\\s+");
  return new RegExp(pattern, "i");
}

/**
 * The "check the agent" step: every risk quote must really be in the original message.
 * Exact matches pass. Matches that differ only in spacing, quote marks or case are
 * replaced with the exact text from the message. Anything else is dropped and logged.
 */
export function verifyRiskQuotes(analysis: DealAnalysis, message: string): { analysis: DealAnalysis; dropped: DroppedRisk[] } {
  const kept: Risk[] = [];
  const dropped: DroppedRisk[] = [];

  for (const risk of analysis.risks) {
    const quote = (risk.quote ?? "").trim();
    if (quote && message.includes(quote)) {
      kept.push({ ...risk, quote });
      continue;
    }
    const loose = quote ? message.match(escapeForLooseMatch(quote)) : null;
    if (loose) {
      kept.push({ ...risk, quote: loose[0] });
      continue;
    }
    dropped.push({ title: risk.title, quote });
    console.warn(`[analyze] Dropped risk "${risk.title}": quote not found in message: "${quote}"`);
  }

  return { analysis: { ...analysis, risks: kept }, dropped };
}
