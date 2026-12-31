"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api/client";
import type { FollowUpInput, NoteKind } from "@/lib/api/types";

type Result = Promise<{ error: string } | undefined>;

async function save(path: string, method: "POST" | "PUT", body: unknown): Result {
  const { error } = await attempt(api<unknown>(path, { method, body }));
  if (error) return { error: error.message };
  refresh();
}

const rfqUrl = (id: string, what: "notes" | "follow-ups") => `/v1/rfqs/${encodeURIComponent(id)}/${what}`;
const followUpUrl = (id: string, step = "") => `/v1/follow-ups/${encodeURIComponent(id)}${step}`;

export async function addNote(rfqId: string, kind: NoteKind, body: string): Result {
  return save(rfqUrl(rfqId, "notes"), "POST", { kind, body });
}

export async function addFollowUp(rfqId: string, input: FollowUpInput): Result {
  return save(rfqUrl(rfqId, "follow-ups"), "POST", input);
}

/** Changes only the fields given. */
export async function changeFollowUp(id: string, changes: Partial<FollowUpInput>): Result {
  return save(followUpUrl(id), "PUT", changes);
}

/** `next` is planned in the same step: either both are saved or neither. */
export async function completeFollowUp(id: string, result: string, next?: FollowUpInput): Result {
  return save(followUpUrl(id, "/complete"), "POST", { result: result.trim() || null, next });
}

export async function cancelFollowUp(id: string): Result {
  return save(followUpUrl(id, "/cancel"), "POST", {});
}
