"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import type { PlanInput, ReviewInput, RfqDetail, RfqOutcome } from "@/lib/api/types";

export async function extractRfq(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const { data, error } = await attempt(
    api<RfqDetail>("/v1/rfqs/extract", { method: "POST", body: { text: String(form.get("text") ?? "") } }),
  );
  // A failed extraction still saves the RFQ; its page explains what happened.
  const id = data?.id ?? error?.rfqId;
  if (id) redirect(`/rfqs/${id}`);
  return { error: error?.message };
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Creates an RFQ from a PDF, Excel file or image. The backend checks the real file type. */
export async function uploadRfq(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a file first." };
  if (file.size > MAX_FILE_BYTES) return { error: "The file is larger than 5 MB. Try a smaller scan or a PDF." };
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const { data: rfq, error } = await attempt(
    api<RfqDetail>("/v1/rfqs/extract-document", {
      method: "POST",
      body: { fileName: file.name.slice(0, 200) || "document", data },
    }),
  );
  // A document that couldn't be read still creates an RFQ; its page explains what happened.
  const id = rfq?.id ?? error?.rfqId;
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

const pipelineUrl = (id: string, step: "plan" | "close" | "reopen") => `/v1/rfqs/${encodeURIComponent(id)}/${step}`;

/** Changes only the fields given. */
export async function planRfq(id: string, changes: PlanInput): Promise<{ error: string } | undefined> {
  const { error } = await attempt(api<RfqDetail>(pipelineUrl(id, "plan"), { method: "PUT", body: changes }));
  if (error) return { error: error.message };
  refresh();
}

export async function closeRfq(id: string, outcome: RfqOutcome, reason: string): Promise<{ error: string } | undefined> {
  const { error } = await attempt(
    api<RfqDetail>(pipelineUrl(id, "close"), { method: "POST", body: { outcome, reason: reason.trim() || null } }),
  );
  if (error) return { error: error.message };
  refresh();
}

export async function reopenRfq(id: string): Promise<{ error: string } | undefined> {
  const { error } = await attempt(api<RfqDetail>(pipelineUrl(id, "reopen"), { method: "POST", body: {} }));
  if (error) return { error: error.message };
  refresh();
}
