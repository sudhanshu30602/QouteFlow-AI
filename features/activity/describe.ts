import { formatMoney } from "@/features/quotes/format";
import { formatDate } from "@/features/rfqs/format";
import { OUTCOMES, PRIORITIES } from "@/features/rfqs/pipeline-info";
import { ROLE_INFO } from "@/features/team/roles";
import type { ActivityAction, ActivityEntity, ActivityEvent, ActivityValue } from "@/lib/api/types";

/** Turns recorded events into plain sentences. */

const ACTIONS: Record<ActivityAction, string> = {
  "rfq.created": "Added the RFQ",
  "rfq.extracted": "Read the RFQ",
  "rfq.extraction_failed": "Couldn't read the RFQ",
  "rfq.updated": "Saved the RFQ as a draft",
  "rfq.confirmed": "Confirmed the RFQ details",
  "rfq.planned": "Changed the planning",
  "rfq.customer_changed": "Changed the linked customer",
  "rfq.closed": "Closed the RFQ",
  "rfq.reopened": "Reopened the RFQ",
  "clarification.sent": "Recorded questions sent to the customer",
  "clarification.answered": "Recorded the customer's answer",
  "match.suggested": "Ran product matching",
  "match.decided": "Chose a product",
  "quote.created": "Created the quote",
  "quote.draft_saved": "Saved the quote draft",
  "quote.submitted": "Asked for approval",
  "quote.approved": "Approved the quote",
  "quote.rejected": "Rejected the quote",
  "quote.changes_requested": "Asked for changes to the quote",
  "quote.reopened": "Reopened the quote for editing",
  "quote.issued": "Issued the quote",
  "quote.version_created": "Started a new quote version",
  "email.sent": "Emailed the quote",
  "email.demo": "Recorded a demo email, not sent",
  "email.failed": "Emailing the quote failed",
  "follow_up.planned": "Planned a follow-up",
  "follow_up.changed": "Changed a follow-up",
  "follow_up.completed": "Completed a follow-up",
  "follow_up.cancelled": "Cancelled a follow-up",
  "note.added": "Added to the timeline",
  "customer.created": "Added a customer",
  "customer.updated": "Changed a customer",
  "customer.archived": "Archived a customer",
  "customer.restored": "Restored a customer",
  "product.created": "Added a product",
  "product.updated": "Changed a product",
  "product.imported": "Imported products",
  "settings.updated": "Changed the workspace settings",
  "team.created": "Created the workspace",
  "team.invited": "Invited someone",
  "team.invitation_revoked": "Withdrew an invitation",
  "team.joined": "Joined the team",
  "team.role_changed": "Changed a role",
  "team.access_off": "Turned off someone's access",
  "team.access_on": "Turned someone's access back on",
};

export const ENTITIES: Record<ActivityEntity, string> = {
  rfq: "RFQs",
  quote: "Quotes",
  follow_up: "Follow-ups",
  customer: "Customers",
  product: "Products",
  organization: "Workspace and imports",
  member: "Team members",
  invitation: "Invitations",
};

const FIELDS: Record<string, string> = {
  customerCompany: "Company",
  customerContactName: "Contact",
  customerEmail: "Email",
  customerPhone: "Phone",
  rfqReference: "Reference",
  requestedDeliveryDate: "Delivery date",
  missingInfo: "Questions for the customer",
  ownerId: "Owner",
  assigneeId: "Who",
  dueDate: "Due",
  customerId: "Customer",
  grandTotal: "Total",
  sku: "SKU",
  taxId: "Tax ID",
  leadTimeDays: "Lead time (days)",
  defaultTaxRate: "Default tax rate (%)",
  maxDiscountPercent: "Discount limit (%)",
  minMarginPercent: "Minimum margin (%)",
  quoteValidityDays: "Quote validity (days)",
};

/** "deliveryEstimate" → "Delivery estimate" */
const words = (field: string) => field.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toUpperCase());
export const fieldLabel = (field: string) => FIELDS[field] ?? words(field);

export const actionLabel = (action: ActivityAction) => ACTIONS[action] ?? words(action.replace(/[._]/g, " "));

const lookup = (labels: Record<string, string>, value: ActivityValue) => labels[String(value)] ?? String(value);
const roleLabel = (value: ActivityValue) => (value !== null && String(value) in ROLE_INFO ? ROLE_INFO[value as keyof typeof ROLE_INFO].label : String(value));

export function valueLabel(field: string, value: ActivityValue): string {
  if (value === null || value === "") return "not set";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (field === "role") return roleLabel(value);
  if (field === "priority") return lookup(PRIORITIES, value);
  if (typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value)) return formatDate(value);
  return typeof value === "number" ? value.toLocaleString("en", { maximumFractionDigits: 4 }) : value;
}

const count = (n: ActivityValue, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** The small facts of an event, e.g. "Version 2 · INR 35,872.00". */
export function facts({ action, details: d }: ActivityEvent): string[] {
  if (action === "rfq.created") return [d.source === "document" ? "From a file" : "From text"];
  if (action === "rfq.extracted" || action === "match.suggested") return [count(d.items, "item")];
  if (action === "rfq.confirmed" || action === "rfq.updated") {
    return [
      ...(d.itemsAdded ? [`${count(d.itemsAdded, "item")} added`] : []),
      ...(d.itemsRemoved ? [`${count(d.itemsRemoved, "item")} removed`] : []),
      ...(d.itemsChanged ? [`${count(d.itemsChanged, "item")} changed`] : []),
    ];
  }
  if (action === "rfq.closed") return [lookup(OUTCOMES, d.outcome)];
  if (action === "rfq.reopened") return [`Was: ${lookup(OUTCOMES, d.outcome).toLowerCase()}`];
  if (action === "clarification.sent") return [count(d.questions, "question")];
  if (action === "clarification.answered") return [`${d.resolved} of ${count(d.questions, "question")} settled`];
  if (action === "match.decided") return [`Item ${d.item}`, d.sku === null ? "Nothing in the catalogue fits" : String(d.sku)];
  if (action.startsWith("quote.")) {
    const currency = String(d.currency);
    const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
    return [`Version ${d.version}`, ...(typeof d.total === "number" ? [formatMoney(d.total, currency, digits)] : [])];
  }
  if (action.startsWith("email.")) {
    return [`Version ${d.version}`, count(d.recipients, "recipient"), ...(Number(d.attempt) > 1 ? [`Attempt ${d.attempt}`] : [])];
  }
  if (action === "note.added") return [lookup({ note: "Note", call: "Call", meeting: "Meeting", message: "Customer message" }, d.kind)];
  if (action === "product.imported") return [`${d.created} added`, `${d.updated} updated`];
  if (action === "team.invited" || action === "team.joined") return [roleLabel(d.role)];
  return [];
}

export function entityUrl({ entity, rfqId }: ActivityEvent): string | null {
  switch (entity.type) {
    case "rfq":
      return `/rfqs/${entity.id}`;
    case "quote":
      return `/quotes/${entity.id}`;
    case "follow_up":
      return rfqId && `/rfqs/${rfqId}`;
    case "customer":
      return `/customers/${entity.id}`;
    case "product":
      return `/products/${entity.id}`;
    default:
      return null;
  }
}
