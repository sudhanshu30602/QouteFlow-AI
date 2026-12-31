import "server-only";
import { attempt } from "@/lib/api/client";
import type { UnreadCount } from "@/lib/api/types";

/** The new count for the bell, or an empty answer with the error's status. */
export async function unreadResponse(request: Promise<UnreadCount>) {
  const { data, error } = await attempt(request);
  const headers = { "cache-control": "private, no-store" };
  return error ? new Response(null, { status: error.status, headers }) : Response.json(data, { headers });
}
