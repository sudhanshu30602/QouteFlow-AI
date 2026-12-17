/** Mirrors the backend's OpenAPI contract (quoteflow-ai-backend, /docs). */

export type RfqStatus = "extracting" | "extracted" | "extraction_failed" | "reviewed";

export interface Membership {
  role: "owner" | "member";
  organization: { id: string; name: string };
}

export interface Me {
  id: string;
  email: string | null;
  /** null until the user creates an organization. */
  membership: Membership | null;
}

export interface RfqSummary {
  id: string;
  status: RfqStatus;
  customerCompany: string | null;
  rfqReference: string | null;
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

export interface RfqDetail extends RfqHeaderValues {
  id: string;
  status: RfqStatus;
  missingInfo: string[];
  injectionSuspected: boolean;
  confidence: number | null;
  items: RfqItem[];
  /** What the AI read, unchanged by later edits. */
  extracted: (RfqHeaderValues & { items: RfqItemValues[] }) | null;
  /** Set while status is "reviewed". */
  reviewedAt: string | null;
  sourceText: string;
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
