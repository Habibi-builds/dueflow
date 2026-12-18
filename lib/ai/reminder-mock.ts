import { formatNaira } from "../format";
import type { ReminderRequest } from "../payments-types";

const ENGLISH = {
  upcoming: "Just a heads-up before the due date. Please let me know when payment is scheduled.",
  due_today: "Payment is due today. Please send the transfer confirmation once paid.",
  late_3: "This payment is now overdue. Could you please confirm when I can expect it?",
  late_7: "This payment is still outstanding. Please confirm a firm payment date today.",
  late_14: "Final payment reminder. Please settle the outstanding balance and send confirmation, or contact me today to agree a payment date.",
};
const PIDGIN = {
  upcoming: "Abeg, make you let me know when payment go land before the due date.",
  due_today: "Payment due today. Abeg send transfer confirmation once you pay.",
  late_3: "Payment don pass due date. Abeg, when I fit expect am?",
  late_7: "This payment still never land. Abeg confirm the exact payment date today.",
  late_14: "Na final payment reminder be this. Abeg pay the balance and send confirmation, or reach me today make we agree payment date.",
};
/** "15 December 2026": how a due date reads in a message to a brand. */
export function longDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
}

/** Hand-written mock fixtures, interpolated only with validated sample invoice facts. */
export function mockReminder(req: ReminderRequest): string {
  const { invoice: i, stage, tone } = req;
  const opener = tone === "professional" ? `Hello ${i.brand},` : tone === "firm" ? `${i.brand},` : `Hi ${i.brand},`;
  return `${opener} ${i.number} has a balance of ${formatNaira(i.balance)}, due ${longDate(i.dueOn)}. ${tone === "pidgin" ? PIDGIN[stage] : ENGLISH[stage]}`;
}
