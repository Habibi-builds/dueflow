// Filler openers AI likes to start messages with ("Hope you're doing well", "Just checking in").
// Replies and reminders should start with the point. Used by the draft and reminder checks.

const FILLER: RegExp[] = [
  // "I hope you're doing well", "Hope this finds you well", "Trust your week is going great"
  /^(i\s+)?(hope|trust)\b.*\b(well|good|great|fine|going|week|day|weekend|health|finds you)\b/i,
  // Pidgin: "Hope say una dey fine", "I hope you dey alright"
  /^(i\s+)?hope\s+(say\s+)?(una|you|all)\s+(dey|de)\b/i,
  // "Just checking in", "Following up", "I wanted to reach out", "I'm just reaching out again"
  /^(i('m|\s+am)?\s+)?(just\s+)?(checking in|following up|wanted to (check in|follow up|reach out)|reaching out)(\s+(with|on|to)\s+you)?(\s+again)?$/i,
  // "How are you doing", "How have you been", "How una dey"
  /^how\s+(are you|have you been|is everything|is your (day|week)|una dey|you dey)\b/i,
];

/** True when a clause is only filler. Clauses with a number or ₦ carry a fact and never count. */
export function isFiller(clause: string): boolean {
  const c = clause.trim().replace(/[!.?,]+$/, "").trim();
  if (!c || /[\d₦]/.test(c)) return false;
  return FILLER.some((re) => re.test(c));
}

/** Matches any filler anywhere, for tests: the phrases a finished message must not contain. */
export const FILLER_PHRASE =
  /\b(hope (you('re| are)|this (message |email |note )?finds you|all is|your (day|week)|say una|una dey)|trust (you|this)|just checking in|checking in (with|on) you|just following up|how are you|how have you been)\b/i;

/**
 * Removes filler clauses (split on , . ! ? and new lines) and tidies what's left.
 * Returns the cleaned text and whether anything was removed.
 */
export function stripFiller(text: string): { text: string; removed: boolean } {
  const parts = text.split(/([,.!?]+\s*|\n+)/);
  let removed = false;
  const kept: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const clause = parts[i] ?? "";
    const sep = parts[i + 1] ?? "";
    if (isFiller(clause)) {
      removed = true;
      // Keep a paragraph break or the end of the greeting ("Hi Ajo Circle,") that came before.
      if (sep.includes("\n") && kept.length) kept.push("\n");
      continue;
    }
    // "Hi Ajo Circle, Abeg ..." reads better as "Hi Ajo Circle, abeg ..." once the filler between is gone.
    const prevSep = kept[kept.length - 1] ?? "";
    const fixed =
      removed && /^,[ \t]*$/.test(prevSep) && /^\s*[A-Z][a-z]/.test(clause) && !/^\s*I\b/.test(clause)
        ? clause.replace(/[A-Z]/, (c) => c.toLowerCase())
        : clause;
    kept.push(fixed, sep);
  }
  if (!removed) return { text, removed };
  let out = kept.join("");
  out = out
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/([.!?])\s*,/g, "$1")
    .replace(/^[\s,]+/, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  // Capitalise the start of each sentence; a greeting's comma keeps the next word as is.
  out = out.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (_, pre: string, ch: string) => pre + ch.toUpperCase());
  return { text: out, removed };
}
