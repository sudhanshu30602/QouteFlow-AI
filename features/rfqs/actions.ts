"use server";

import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import type { RfqDetail } from "@/lib/api/types";

export async function extractRfq(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const { data, error } = await attempt(
    api<RfqDetail>("/v1/rfqs/extract", { method: "POST", body: { text: String(form.get("text") ?? "") } }),
  );
  // A failed extraction still saves the RFQ; its page explains what happened.
  const id = data?.id ?? error?.rfqId;
  if (id) redirect(`/rfqs/${id}`);
  return { error: error?.message };
}
