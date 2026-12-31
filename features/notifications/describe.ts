import { formatDate } from "@/features/rfqs/format";
import type { AppNotification, NotificationKind } from "@/lib/api/types";

export const KINDS: Record<NotificationKind, { label: string; hint: string }> = {
  rfq_assigned: { label: "RFQs given to you", hint: "When someone makes you the owner of an RFQ." },
  follow_up_assigned: { label: "Follow-ups given to you", hint: "When someone plans a follow-up for you." },
  approval_requested: { label: "Approval requests", hint: "When a quote needs a decision and your role can approve quotes." },
  approval_decided: { label: "Decisions on your quotes", hint: "When a quote you sent for approval is approved, rejected or needs changes." },
  follow_up_overdue: { label: "Overdue follow-ups", hint: "The day after your follow-up was due." },
  rfq_due: { label: "Quotes due soon", hint: "The day before an RFQ you own is due, until its quote is issued." },
};

const DECISIONS = { approved: "approved", rejected: "rejected", changes_requested: "asked for changes to" };

/** One sentence, the facts under it, and the page to go to. */
export function describe(n: AppNotification): { text: string; facts: string[]; href: string } {
  const who = n.actor?.email ?? "Someone";
  const rfq = [n.rfq.customer ?? "Unknown customer", n.rfq.reference].filter(Boolean).join(" · ");
  const quote = n.quote ? `${n.quote.number}${n.quote.version ? ` version ${n.quote.version}` : ""}` : "a quote";
  const followUp = n.followUp?.title ?? "a follow-up";
  const date = n.dueDate && formatDate(n.dueDate);
  const rfqPage = `/rfqs/${n.rfq.id}`;
  const quotePage = n.quote ? `/quotes/${n.quote.id}` : rfqPage;
  switch (n.kind) {
    case "rfq_assigned":
      return { text: `${who} gave you an RFQ`, facts: [rfq], href: rfqPage };
    case "follow_up_assigned":
      return { text: `${who} gave you a follow-up: ${followUp}`, facts: [rfq, ...(date ? [`Due ${date}`] : [])], href: rfqPage };
    case "approval_requested":
      return { text: `${who} asked for approval of ${quote}`, facts: [rfq], href: quotePage };
    case "approval_decided":
      return { text: `${who} ${n.decision ? DECISIONS[n.decision] : "decided on"} ${quote}`, facts: [rfq], href: quotePage };
    case "follow_up_overdue":
      return { text: `Overdue follow-up: ${followUp}`, facts: [rfq, ...(date ? [`Was due ${date}`] : [])], href: rfqPage };
    case "rfq_due":
      return { text: date ? `Quote due ${date}` : "Quote due soon", facts: [rfq], href: rfqPage };
  }
}
