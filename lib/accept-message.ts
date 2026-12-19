// The message that opens in WhatsApp when a deal is accepted. Plain template, no AI call,
// so WhatsApp can open on the tap itself (browsers block windows opened after a wait).

import { formatNaira } from "./format";
import type { Deal } from "./sample-deals";

function list(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Uses the saved Accept reply if there is one, else the deal's own facts. Never adds terms. */
export function acceptMessage(deal: Deal): string {
  if (deal.draft?.kind === "accept" && deal.draft.message.trim()) return deal.draft.message;

  const pidgin = deal.analysis?.language === "pidgin";
  const name = deal.brand && deal.brand !== "Unnamed brand" ? ` ${deal.brand}` : "";
  const work = list(deal.deliverables.map((d) => d.task));
  const fee = deal.fee ? ` for ${formatNaira(deal.fee)}` : "";
  const terms = work || fee ? `: ${work || "the work"}${fee}` : "";
  const upfront = deal.upfrontAmount ?? deal.analysis?.upfront_amount ?? null;

  const lines = pidgin
    ? [`Good day${name}, I don accept the deal${terms}.`, upfront ? `Abeg send the ${formatNaira(upfront)} upfront make I start.` : ""]
    : [`Hi${name}, I accept the deal${terms}.`, upfront ? `Please send the ${formatNaira(upfront)} upfront so I can start.` : ""];
  return lines.filter(Boolean).join(" ");
}

/** With a number, WhatsApp opens that chat. Without one, it asks which chat. */
export function acceptWhatsAppLink(deal: Deal): string {
  return `https://wa.me/${deal.brandWhatsApp ?? ""}?text=${encodeURIComponent(acceptMessage(deal))}`;
}
