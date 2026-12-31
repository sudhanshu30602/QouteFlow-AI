"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api/client";
import type { ClarificationDraft } from "@/lib/api/types";

const url = (rfqId: string, step = "") => `/v1/rfqs/${encodeURIComponent(rfqId)}/clarifications${step}`;

/** Saves nothing: the draft exists only in the form until a person records it as sent. */
export async function draftQuestions(rfqId: string, questions: string[]): Promise<{ draft: ClarificationDraft } | { error: string }> {
  const { data, error } = await attempt(api<ClarificationDraft>(url(rfqId, "/draft"), { method: "POST", body: { questions } }));
  return error ? { error: error.message } : { draft: data };
}

async function save(path: string, body: unknown): Promise<{ error: string } | undefined> {
  const { error } = await attempt(api<unknown>(path, { method: "POST", body }));
  if (error) return { error: error.message };
  refresh();
}

export async function recordSent(rfqId: string, input: { questions: string[]; subject: string; message: string }) {
  return save(url(rfqId), input);
}

export async function recordAnswer(rfqId: string, id: string, input: { answer: string; resolved: string[] }) {
  return save(url(rfqId, `/${encodeURIComponent(id)}/answer`), input);
}
