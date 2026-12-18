// Brand contact details: WhatsApp number normalising and email checking. Pure, safe for client code.

export type PhoneCheck = { ok: true; number: string } | { ok: false; error: string };

/**
 * Normalises a number for wa.me links (digits only, country code first, no +).
 * Nigerian numbers in any common form become 234XXXXXXXXXX:
 *   08012345678, 8012345678, +234 801 234 5678, 234-801-234-5678, +234 0801 234 5678
 * Other countries are accepted only when written with a leading + (8 to 15 digits).
 */
export function normalizeWhatsApp(input: string): PhoneCheck {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Enter a number." };
  if (/[^\d\s+().-]/.test(raw)) return { ok: false, error: "Use digits only, like 0801 234 5678." };

  const plus = raw.startsWith("+") || raw.startsWith("00");
  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("00")) digits = digits.slice(2);

  let local: string | null = null;
  if (digits.startsWith("234")) local = digits.slice(3).replace(/^0/, "");
  else if (!plus && digits.length === 11 && digits.startsWith("0")) local = digits.slice(1);
  else if (!plus && digits.length === 10) local = digits;

  if (local !== null) {
    return /^[789][01]\d{8}$/.test(local)
      ? { ok: true, number: `234${local}` }
      : { ok: false, error: "That doesn't look like a Nigerian mobile number, e.g. 0801 234 5678." };
  }
  if (plus && /^[1-9]\d{7,14}$/.test(digits)) return { ok: true, number: digits };
  return { ok: false, error: "That doesn't look like a valid number, e.g. 0801 234 5678." };
}

/** "2348012345678" -> "+234 801 234 5678" (other countries: "+" and the digits). */
export function formatWhatsApp(number: string): string {
  const m = number.match(/^234(\d{3})(\d{3})(\d{4})$/);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : `+${number}`;
}

export function isValidEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.trim());
}
