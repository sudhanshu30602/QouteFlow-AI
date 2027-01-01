/** Mirrors the backend's OpenAPI contract (quoteflow-ai-backend, /docs). */

export type RfqStatus = "extracting" | "extracted" | "extraction_failed" | "reviewed";

export type Role = "owner" | "admin" | "sales_manager" | "sales_rep" | "procurement" | "approver" | "viewer";

export type Permission =
  | "manageTeam" | "manageSettings" | "editRfqs" | "assignRfqs" | "editCustomers" | "editCatalogue" | "matchProducts" | "editQuotes"
  | "approveQuotes" | "viewCosts" | "viewActivity";

export interface Membership {
  role: Role;
  /** What this role may do. The backend enforces it; the app only hides controls. */
  permissions: Permission[];
  /** Access turned off by an admin. */
  deactivated: boolean;
  organization: { id: string; name: string };
}

export interface PendingInvitation {
  id: string;
  role: Role;
  organization: { id: string; name: string };
}

export interface Me {
  id: string;
  email: string | null;
  /** null until the user creates or joins an organization. */
  membership: Membership | null;
  /** Open invitations for this email, while not in an organization. */
  invitations: PendingInvitation[];
}

export interface TeamMember {
  userId: string;
  email: string | null;
  role: Role;
  deactivated: boolean;
  isYou: boolean;
  joinedAt: string;
}

export interface Team {
  members: TeamMember[];
  invitations: { id: string; email: string; role: Role; createdAt: string }[];
}

export type RfqPriority = "low" | "normal" | "high" | "urgent";
export type RfqOutcome = "won" | "lost" | "cancelled" | "closed";

interface RfqPlan {
  /** `active` false: their access was turned off. */
  owner: { id: string; email: string | null; active: boolean } | null;
  priority: RfqPriority;
  /** YYYY-MM-DD: when our quote is due, not the customer's delivery date. */
  dueDate: string | null;
  /** Open and past the due date (UTC). */
  overdue: boolean;
}

/** Only the fields given are changed. */
export interface PlanInput {
  ownerId?: string | null;
  priority?: RfqPriority;
  dueDate?: string | null;
}

export interface RfqListQuery {
  state?: "open" | "closed" | "all";
  q?: string;
  status?: RfqStatus;
  outcome?: RfqOutcome;
  /** A member's user id, "me" or "none". */
  owner?: string;
  priority?: RfqPriority;
  overdue?: "true";
  receivedFrom?: string;
  receivedTo?: string;
  sort?: "due";
  cursor?: string;
}

export interface RfqSummary extends RfqPlan {
  id: string;
  status: RfqStatus;
  /** null while open. */
  outcome: RfqOutcome | null;
  customerCompany: string | null;
  /** The customer record a person linked the RFQ to. */
  linkedCustomer: { id: string; name: string } | null;
  rfqReference: string | null;
  /** Due date of the earliest open follow-up, YYYY-MM-DD. */
  nextFollowUp: string | null;
  itemCount: number;
  confidence: number | null;
  injectionSuspected: boolean;
  createdAt: string;
}

export interface RfqList {
  items: RfqSummary[];
  nextCursor: string | null;
}

export interface RfqItemValues {
  description: string;
  productCode: string | null;
  quantity: number | null;
  unit: string | null;
  specs: string[];
  targetPrice: number | null;
}

export interface RfqItem extends RfqItemValues {
  id: string;
  position: number;
  /** Index in `extracted.items`; null if a person added the item. */
  extractedIndex: number | null;
}

export interface RfqHeaderValues {
  customer: {
    company: string | null;
    contactName: string | null;
    email: string | null;
    phone: string | null;
  };
  rfqReference: string | null;
  /** YYYY-MM-DD */
  requestedDeliveryDate: string | null;
  deliveryLocation: string | null;
  currency: string | null;
  paymentTerms: string | null;
  notes: string | null;
}

/** Offsets into the RFQ's sourceText. */
export interface Span {
  start: number;
  end: number;
}

/** null: the AI gave a value that isn't written in the text this way. Missing: the AI gave no value. */
export interface RfqEvidence {
  header: Partial<Record<
    | "company" | "contactName" | "email" | "phone" | "rfqReference" | "requestedDeliveryDate" | "deliveryLocation" | "currency"
    | "paymentTerms" | "notes",
    Span | null
  >>;
  /** In the order of `extracted.items`. */
  items: Partial<Record<"description" | "productCode" | "quantity" | "unit" | "targetPrice", Span | null>>[];
}

export interface RfqDetail extends RfqHeaderValues, RfqPlan {
  id: string;
  status: RfqStatus;
  /** How it ended; null while open. A closed RFQ and its quote can't be changed until it is reopened. */
  outcome: { result: RfqOutcome; reason: string | null; closedAt: string; closedBy: string | null } | null;
  missingInfo: string[];
  injectionSuspected: boolean;
  confidence: number | null;
  items: RfqItem[];
  /** What the AI read, unchanged by later edits. */
  extracted: (RfqHeaderValues & { items: RfqItemValues[] }) | null;
  /** Where the values in `extracted` are written. */
  evidence: RfqEvidence | null;
  /** Set while status is "reviewed". */
  reviewedAt: string | null;
  /** The customer record a person linked this RFQ to; `customer` is what the RFQ itself says. */
  linkedCustomer: { id: string; name: string; archived: boolean } | null;
  /** Existing customers with the same name or email as the RFQ's; empty once linked. */
  suggestedCustomers: { id: string; name: string; reason: "same_name" | "same_email" }[];
  /** The last AI step (reading the document, or extracting fields). */
  latestExtraction: {
    kind: "extract" | "transcribe";
    status: "succeeded" | "failed";
    model: string;
    latencyMs: number | null;
    error: string | null;
    createdAt: string;
  } | null;
  /** Pasted text, or the transcription of the uploaded document. */
  sourceText: string;
  source: {
    kind: "text" | "document";
    document: { fileName: string; mimeType: string; sizeBytes: number } | null;
  };
  createdAt: string;
  /** Version marker: sent back on save so nobody's changes are overwritten. */
  updatedAt: string;
}

export interface ReviewInput extends RfqHeaderValues {
  updatedAt: string;
  confirm: boolean;
  missingInfo: string[];
  /** Items without an id are added; existing items left out are removed. */
  items: (RfqItemValues & { id?: string })[];
}

export interface ProductInput {
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  unit: string;
  /** null = not known. Show it as missing, never as 0. */
  price: number | null;
  /** What one unit costs us, in the same currency. Missing if your role can't see costs; left out when saving, it stays as it is. */
  cost?: number | null;
  currency: string | null;
  leadTimeDays: number | null;
  active: boolean;
}

export interface Product extends ProductInput {
  id: string;
  updatedAt: string;
}

export interface ProductList {
  items: Product[];
  nextCursor: string | null;
}

export interface ItemMatch {
  itemId: string;
  /** "suggested" waits for a person; "accepted" and "no_match" are a person's decisions. */
  status: "unmatched" | "suggested" | "accepted" | "no_match";
  product: Product | null;
  /** "unranked": the AI was unavailable, so candidates are plain search results. */
  outcome: "match" | "ambiguous" | "none" | "unranked" | null;
  source: "exact_sku" | "ai" | "search" | null;
  confidence: "high" | "medium" | "low" | null;
  reason: string | null;
  candidates: Product[];
}

export interface RfqMatches {
  /** One per RFQ item, in order. */
  items: ItemMatch[];
  /** AI wasn't fully available in the last run, so suggestions may be missing. */
  aiUnavailable: boolean;
  /** New products that search finds by words only, for a few minutes. */
  productsNotIndexed: number;
}

export interface Settings {
  /** Currency of new quotes. Quotes can't be created until it is set. */
  currency: string | null;
  defaultTaxRate: number;
  /** Line discounts above this % need approval. */
  maxDiscountPercent: number;
  /** Lines with a margin below this % need approval; null = not checked. Missing if your role can't see costs. */
  minMarginPercent?: number | null;
  quoteValidityDays: number;
  /** Quotes with a grand total at or above this need approval; null = no value limit. */
  approvalThreshold: number | null;
  legalName: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  taxId: string | null;
  /** Changes with the logo; null = no logo. */
  logoId: string | null;
}

export interface Party {
  name: string | null;
  contactName?: string | null;
  /** Customer: delivery location. Seller: business address. */
  address: string | null;
  /** Customer only: the linked customer record's address. */
  billingAddress?: string | null;
  email: string | null;
  phone: string | null;
  taxId?: string | null;
}

export interface LineAmounts {
  gross: number | null;
  discount: number | null;
  net: number | null;
  tax: number | null;
  /** net + tax; null while the line has no unit price. */
  total: number | null;
}

export interface QuoteLineInput {
  rfqItemId: string | null;
  productId: string | null;
  sku: string | null;
  description: string;
  unit: string;
  quantity: number;
  /** null = not priced yet. */
  unitPrice: number | null;
  discountPercent: number;
  taxRate: number;
}

export interface QuoteLine extends QuoteLineInput, LineAmounts {
  id: string;
}

/** Our costs and margins on a quote version, for roles with viewCosts. */
export interface QuoteCosts {
  /** In line order; null while the price or the cost isn't known. */
  lines: ({ unitCost: number; cost: number; margin: number; marginPercent: number | null; belowMinimum: boolean } | null)[];
  totals: { net: number; cost: number; margin: number; marginPercent: number | null; linesWithoutMargin: number };
  minMarginPercent: number | null;
}

export interface ChargeInput {
  label: string;
  amount: number;
  taxRate: number;
}

export interface Totals {
  subtotal: number;
  discountTotal: number;
  chargesTotal: number;
  taxTotal: number;
  grandTotal: number;
  /** Lines without a unit price, left out of the totals. */
  unpricedLines: number;
}

export type QuoteStatus = "draft" | "pending_approval" | "approved" | "issued";

export interface ApprovalStep {
  action: "submitted" | "approved" | "rejected" | "changes_requested" | "reopened";
  comment: string | null;
  /** Email of the person. */
  by: string | null;
  byUserId: string;
  /** The version's total at that moment. */
  grandTotal: number;
  at: string;
}

export interface ApprovalQueueItem {
  quoteId: string;
  number: string;
  customerCompany: string | null;
  version: number;
  currency: string;
  grandTotal: number;
  reasons: string[];
  submittedAt: string;
  submittedBy: string | null;
  submittedByUserId: string | null;
}

export interface QuoteVersion {
  version: number;
  /** Issued versions never change; edits go into a new version. */
  status: QuoteStatus;
  currency: string;
  pricingRules: { version: string; currency: string; minorDigits: number; rounding: string; maxDiscountPercent: number };
  customer: Party;
  /** Copied from settings when issued; null while draft. */
  seller: Party | null;
  validUntil: string | null;
  deliveryEstimate: string | null;
  paymentTerms: string | null;
  notes: string | null;
  exclusions: string | null;
  lines: QuoteLine[];
  charges: (ChargeInput & { tax: number; total: number })[];
  totals: Totals;
  approval: {
    /** Why approval is needed; empty = not needed. Drafts: evaluated now; others: as decided at submission. */
    reasons: string[];
    history: ApprovalStep[];
  };
  issuedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteDetail {
  id: string;
  number: string;
  rfqId: string;
  versions: { version: number; status: QuoteStatus; grandTotal: number; issuedAt: string | null }[];
  current: QuoteVersion;
  /** The RFQ's unanswered questions for the customer. */
  openQuestions: string[];
  createdAt: string;
}

export interface QuoteSummary {
  id: string;
  number: string;
  rfqId: string;
  customerCompany: string | null;
  version: number;
  status: QuoteStatus;
  currency: string;
  grandTotal: number;
  updatedAt: string;
}

export interface QuoteEmail {
  id: string;
  version: number;
  /** "sent": the email service accepted it. "demo": no service is connected, nothing was sent. */
  status: "sending" | "sent" | "demo" | "failed";
  to: string[];
  cc: string[];
  subject: string;
  message: string;
  fileName: string;
  error: string | null;
  attempts: number;
  by: string | null;
  createdAt: string;
  /** Only set when status is "sent". */
  sentAt: string | null;
}

export interface QuoteEmails {
  mode: "live" | "demo";
  from: string | null;
  replyTo: string | null;
  /** Suggested email for the latest version; null while it can't be sent (see `blocked`). */
  draft: { version: number; to: string[]; subject: string; message: string; fileName: string } | null;
  blocked: string | null;
  /** Newest first. */
  items: QuoteEmail[];
}

export interface SendQuoteInput {
  /** One per email: repeating it never sends twice. */
  requestId: string;
  version: number;
  to: string[];
  cc: string[];
  subject: string;
  message: string;
}

export interface PricePreview {
  lines: LineAmounts[];
  charges: { tax: number; total: number }[];
  totals: Totals;
  /** Why these values would need approval; empty = they wouldn't. */
  approvalReasons: string[];
  /** null if your role can't see costs. */
  costs: QuoteCosts | null;
}

export interface AiStep {
  runs: number;
  failed: number;
  retries: number;
  latencyP50Ms: number | null;
  latencyP95Ms: number | null;
  inputTokens: number;
  outputTokens: number;
}

export interface AiUsage {
  days: number;
  since: string;
  extraction: AiStep;
  transcription: AiStep;
  clarification: AiStep;
  matching: { runs: number; items: number; degraded: number; latencyP50Ms: number | null; latencyP95Ms: number | null; inputTokens: number; outputTokens: number };
  /** estimatedCostUsd is null unless token prices are configured on the backend. */
  tokens: { input: number; output: number; estimatedCostUsd: number | null };
  daily: { day: string; succeeded: number; failed: number }[];
  corrections: {
    rfqsReviewed: number;
    rfqsUntouched: number;
    fieldEdits: Record<string, number>;
    items: { extracted: number; edited: number; removed: number; added: number };
  };
  suggestions: {
    decided: number;
    acceptedAsSuggested: number;
    changed: number;
    choseFromSeveral: number;
    agreedNothingFits: number;
    overrodeNothingFits: number;
    pending: number;
  };
}

export interface CustomerInput {
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxId: string | null;
  notes: string | null;
}

export interface Customer extends CustomerInput {
  id: string;
  /** Archived customers can't be linked to new RFQs but stay on old ones. */
  archived: boolean;
  rfqCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerList {
  items: Customer[];
  nextCursor: string | null;
}

export interface CustomerDetail extends Customer {
  /** Newest first, at most 100. */
  rfqs: {
    id: string;
    status: RfqStatus;
    rfqReference: string | null;
    itemCount: number;
    createdAt: string;
    /** The RFQ's quote and its latest version. */
    quote: { id: string; number: string; version: number; status: QuoteStatus; currency: string; grandTotal: number } | null;
  }[];
}

export interface FollowUp {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  dueDate: string;
  status: "open" | "done" | "cancelled";
  /** Open and past the due date (UTC). */
  overdue: boolean;
  /** `active` false: their access was turned off. */
  assignee: { id: string; email: string | null; active: boolean };
  result: string | null;
  finishedAt: string | null;
  finishedBy: string | null;
  rfq: { id: string; customer: string | null; reference: string | null };
  createdAt: string;
}

export interface FollowUpInput {
  title: string;
  dueDate: string;
  assigneeId: string;
}

export interface FollowUpList {
  items: FollowUp[];
  nextCursor: string | null;
  /** Open ones, for the same assignee. */
  counts: { overdue: number; today: number; upcoming: number };
}

export type NoteKind = "note" | "call" | "meeting" | "message";

export type TimelineEvent = { id: string; at: string; by: string | null } & (
  | { type: "note"; kind: NoteKind; body: string }
  | { type: "follow_up_done"; title: string; result: string | null }
  | { type: "email"; status: QuoteEmail["status"]; to: string[]; subject: string; quoteId: string; version: number }
);

export interface Timeline {
  /** Open ones, earliest due first. */
  followUps: FollowUp[];
  /** Newest first. */
  events: TimelineEvent[];
}

export type ActivityAction =
  | "rfq.created" | "rfq.extracted" | "rfq.extraction_failed" | "rfq.updated" | "rfq.confirmed" | "rfq.planned" | "rfq.customer_changed" | "rfq.closed" | "rfq.reopened"
  | "clarification.sent" | "clarification.answered"
  | "match.suggested" | "match.decided"
  | "quote.created" | "quote.draft_saved" | "quote.submitted" | "quote.approved" | "quote.rejected" | "quote.changes_requested" | "quote.reopened" | "quote.issued" | "quote.version_created"
  | "email.sent" | "email.demo" | "email.failed"
  | "follow_up.planned" | "follow_up.changed" | "follow_up.completed" | "follow_up.cancelled"
  | "note.added"
  | "customer.created" | "customer.updated" | "customer.archived" | "customer.restored"
  | "product.created" | "product.updated" | "product.imported"
  | "settings.updated"
  | "team.created" | "team.invited" | "team.invitation_revoked" | "team.joined" | "team.role_changed" | "team.access_off" | "team.access_on";

export type ActivityEntity = "rfq" | "quote" | "follow_up" | "customer" | "product" | "organization" | "member" | "invitation";
export type ActivityValue = string | number | boolean | null;

export interface ActivityEvent {
  id: number;
  at: string;
  /** null: done by the system. */
  actor: { id: string; email: string | null } | null;
  action: ActivityAction;
  entity: { type: ActivityEntity; id: string; label: string | null };
  rfqId: string | null;
  /** Without from and to: it changed, but the value is private and wasn't recorded. */
  changes: { field: string; from?: ActivityValue; to?: ActivityValue }[];
  details: Record<string, ActivityValue>;
}

export interface ActivityList {
  /** Newest first. */
  items: ActivityEvent[];
  nextBefore: number | null;
}

export type NotificationKind = "rfq_assigned" | "follow_up_assigned" | "approval_requested" | "approval_decided" | "follow_up_overdue" | "rfq_due";

export interface AppNotification {
  id: number;
  kind: NotificationKind;
  at: string;
  read: boolean;
  /** null: a date reminder. */
  actor: { id: string; email: string | null } | null;
  rfq: { id: string; customer: string | null; reference: string | null };
  quote: { id: string; number: string; version: number | null } | null;
  followUp: { id: string; title: string } | null;
  decision: "approved" | "rejected" | "changes_requested" | null;
  /** YYYY-MM-DD, as it was when the notification was made. */
  dueDate: string | null;
}

export interface UnreadCount {
  unread: number;
}

export interface NotificationList extends UnreadCount {
  /** Newest first. */
  items: AppNotification[];
  nextBefore: number | null;
}

export interface FollowUpCounts {
  overdue: number;
  today: number;
  upcoming: number;
}

export interface CurrencyAmount {
  currency: string;
  count: number;
  value: number;
}

/** Every number is defined in the backend's src/dashboard/schemas.ts. Days are UTC. */
export interface Dashboard {
  /** Open RFQs only. */
  rfqs: {
    open: number;
    new: number;
    /** YYYY-MM-DD */
    newSince: string;
    unassigned: number;
    overdue: number;
    dueSoon: number;
    byStatus: Record<RfqStatus, number>;
  };
  followUps: FollowUpCounts;
  mine: { open: number; overdue: number; dueSoon: number; followUps: FollowUpCounts };
  /** Latest versions, on open RFQs. */
  quotes: { status: QuoteStatus; count: number; amounts: CurrencyAmount[] }[];
  results: { since: string; won: number; lost: number; other: number; wonAmounts: CurrencyAmount[] };
}

/** A message with questions that a person recorded as sent to the customer. */
export interface Clarification {
  id: string;
  /** As they stood on the RFQ. */
  questions: string[];
  subject: string;
  message: string;
  sentAt: string;
  sentBy: string | null;
  answer: { text: string; resolved: string[]; at: string; by: string | null } | null;
}

export interface ClarificationDraft {
  subject: string;
  message: string;
  /** original: the AI wasn't available. mixed: it worded only some questions. */
  wording: "ai" | "mixed" | "original";
}
