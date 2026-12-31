"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api/client";
import type { NotificationKind } from "@/lib/api/types";

type Result = Promise<{ error: string } | undefined>;

async function save(path: string, method: "POST" | "PUT", body: unknown): Result {
  const { error } = await attempt(api<unknown>(`/v1/notifications/${path}`, { method, body }));
  if (error) return { error: error.message };
  refresh();
}

export async function setRead(id: number, read: boolean): Result {
  return save(encodeURIComponent(id), "PUT", { read });
}

/** `upTo`: the newest one on screen, so one that arrives meanwhile stays unread. */
export async function markAllRead(upTo: number): Result {
  return save("read-all", "POST", { upTo });
}

export async function savePreferences(muted: NotificationKind[]): Result {
  return save("preferences", "PUT", { muted });
}
