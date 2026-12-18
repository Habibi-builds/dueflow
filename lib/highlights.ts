/** A piece of the original message. risk is the index of the risk it belongs to, or null. */
export type Segment = { text: string; risk: number | null };

/**
 * Splits a message into plain and highlighted pieces, one highlight per risk quote.
 * Uses the first place each quote appears that doesn't overlap an earlier highlight.
 * Quotes that can't be placed are skipped (their risk card still shows).
 */
export function highlightSegments(message: string, quotes: string[]): Segment[] {
  const ranges: { start: number; end: number; risk: number }[] = [];

  quotes.forEach((quote, risk) => {
    if (!quote) return;
    let from = 0;
    while (from <= message.length) {
      const start = message.indexOf(quote, from);
      if (start === -1) return;
      const end = start + quote.length;
      if (!ranges.some((r) => start < r.end && end > r.start)) {
        ranges.push({ start, end, risk });
        return;
      }
      from = start + 1;
    }
  });

  ranges.sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let at = 0;
  for (const r of ranges) {
    if (r.start > at) segments.push({ text: message.slice(at, r.start), risk: null });
    segments.push({ text: message.slice(r.start, r.end), risk: r.risk });
    at = r.end;
  }
  if (at < message.length) segments.push({ text: message.slice(at), risk: null });
  return segments;
}
