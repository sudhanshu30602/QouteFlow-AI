import { unreadResponse } from "@/features/notifications/unread-response";
import { api } from "@/lib/api/client";
import type { UnreadCount } from "@/lib/api/types";

/** Marks one as read while the browser is already going to the page it links to. */
export async function POST(_request: Request, ctx: RouteContext<"/notifications/[id]/opened">) {
  const { id } = await ctx.params;
  return unreadResponse(api<UnreadCount>(`/v1/notifications/${encodeURIComponent(id)}`, { method: "PUT", body: { read: true } }));
}
