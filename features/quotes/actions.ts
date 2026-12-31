"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import { getQuotes } from "@/lib/api/queries";
import type { ChargeInput, PricePreview, QuoteDetail, QuoteEmail, QuoteLineInput, SendQuoteInput } from "@/lib/api/types";

export interface ActionError {
  error: string;
  /** Every problem the backend listed, e.g. what blocks issuing. */
  problems?: string[];
  code?: string;
}

const quoteUrl = (id: string, suffix = "") => `/v1/quotes/${encodeURIComponent(id)}${suffix}`;

/** Creates the RFQ's quote and opens it. If it already has one, opens that. */
export async function createQuote(rfqId: string): Promise<ActionError | undefined> {
  const { data, error } = await attempt(
    api<QuoteDetail>(`/v1/rfqs/${encodeURIComponent(rfqId)}/quotes`, { method: "POST", body: {} }),
  );
  if (error?.code === "QUOTE_EXISTS") {
    const existing = await attempt(getQuotes(rfqId));
    if (existing.data?.items[0]) redirect(`/quotes/${existing.data.items[0].id}`);
  }
  if (error) return { error: error.message, code: error.code };
  redirect(`/quotes/${data.id}`);
}

/** Totals for unsaved edits, from the backend's pricing code. Saves nothing. */
export async function previewPrices(
  id: string,
  body: { lines: QuoteLineInput[]; charges: ChargeInput[] },
): Promise<{ data: PricePreview } | ActionError> {
  const { data, error } = await attempt(api<PricePreview>(quoteUrl(id, "/price"), { method: "POST", body }));
  return error ? { error: error.message, code: error.code } : { data };
}

export interface DraftValues {
  updatedAt: string;
  validUntil: string | null;
  deliveryEstimate: string | null;
  paymentTerms: string | null;
  notes: string | null;
  exclusions: string | null;
  lines: QuoteLineInput[];
  charges: ChargeInput[];
}

export async function saveDraft(id: string, body: DraftValues): Promise<ActionError | undefined> {
  const { error } = await attempt(api<QuoteDetail>(quoteUrl(id, "/draft"), { method: "PUT", body }));
  if (error) return { error: error.message, problems: error.details, code: error.code };
  refresh();
}

export async function issueQuote(id: string, updatedAt: string): Promise<ActionError | undefined> {
  const { error } = await attempt(api<QuoteDetail>(quoteUrl(id, "/issue"), { method: "POST", body: { updatedAt } }));
  if (error) {
    return error.details.length > 1
      ? { error: "The quote can't be issued yet:", problems: error.details, code: error.code }
      : { error: error.message, code: error.code };
  }
  redirect(`/quotes/${id}`);
}

export async function newVersion(id: string): Promise<ActionError | undefined> {
  const { error } = await attempt(api<QuoteDetail>(quoteUrl(id, "/versions"), { method: "POST", body: {} }));
  if (error) return { error: error.message, code: error.code };
  redirect(`/quotes/${id}`);
}

export async function submitForApproval(id: string, updatedAt: string): Promise<ActionError | undefined> {
  const { error } = await attempt(api<QuoteDetail>(quoteUrl(id, "/submit"), { method: "POST", body: { updatedAt } }));
  if (error) {
    return error.details.length > 1
      ? { error: "Finish the quote before asking for approval:", problems: error.details, code: error.code }
      : { error: error.message, code: error.code };
  }
  refresh();
}

export async function decideApproval(
  id: string,
  body: { decision: "approve" | "reject" | "request_changes"; comment: string | null; updatedAt: string },
): Promise<ActionError | undefined> {
  const { error } = await attempt(api<QuoteDetail>(quoteUrl(id, "/decision"), { method: "POST", body }));
  if (error) return { error: error.message, code: error.code };
  refresh();
}

export async function reopenQuote(id: string, updatedAt: string): Promise<ActionError | undefined> {
  const { error } = await attempt(api<QuoteDetail>(quoteUrl(id, "/reopen"), { method: "POST", body: { updatedAt } }));
  if (error) return { error: error.message, code: error.code };
  refresh();
}

/** The answer says what really happened to the email: sent, demo (nothing sent) or failed. */
export async function sendQuote(id: string, body: SendQuoteInput): Promise<{ status: QuoteEmail["status"] } | ActionError> {
  const { data, error } = await attempt(api<QuoteEmail>(quoteUrl(id, "/emails"), { method: "POST", body }));
  if (error) return { error: error.message, code: error.code };
  refresh();
  return { status: data.status };
}

/** A retry that fails again shows its reason in the list. */
export async function retryEmail(id: string, emailId: string): Promise<ActionError | undefined> {
  const { error } = await attempt(
    api<QuoteEmail>(quoteUrl(id, `/emails/${encodeURIComponent(emailId)}/retry`), { method: "POST", body: {} }),
  );
  if (error) return { error: error.message, code: error.code };
  refresh();
}
