"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import type { ReviewInput, RfqDetail } from "@/lib/api/types";

export async function extractRfq(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const { data, error } = await attempt(
    api<RfqDetail>("/v1/rfqs/extract", { method: "POST", body: { text: String(form.get("text") ?? "") } }),
  );
  // A failed extraction still saves the RFQ; its page explains what happened.
  const id = data?.id ?? error?.rfqId;
  if (id) redirect(`/rfqs/${id}`);
  return { error: error?.message };
}

/** Returns nothing when saved; the page then re-renders with the stored values. */
export async function saveReview(id: string, input: ReviewInput): Promise<{ error: string; conflict: boolean } | undefined> {
  const { error } = await attempt(
    api<RfqDetail>(`/v1/rfqs/${encodeURIComponent(id)}/review`, { method: "PUT", body: input }),
  );
  if (error) return { error: error.message, conflict: error.code === "CONFLICT" };
  refresh();
}
