import { unreadResponse } from "@/features/notifications/unread-response";
import { getUnreadCount } from "@/lib/api/queries";

/** Polled by the bell in the header. */
export async function GET() {
  return unreadResponse(getUnreadCount());
}
