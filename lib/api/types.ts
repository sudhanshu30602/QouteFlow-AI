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

export interface RfqItem {
  id: string;
  position: number;
  description: string;
  productCode: string | null;
  quantity: number | null;
  unit: string | null;
  specs: string[];
  targetPrice: number | null;
}

export interface RfqDetail {
  id: string;
  status: RfqStatus;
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
  missingInfo: string[];
  injectionSuspected: boolean;
  confidence: number | null;
  items: RfqItem[];
  sourceText: string;
  createdAt: string;
}
