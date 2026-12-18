/** ₦120,000: naira sign, commas, no decimals. */
export function formatNaira(amount: number): string {
  return "₦" + Math.round(amount).toLocaleString("en-NG", { maximumFractionDigits: 0 });
}
