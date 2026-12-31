import type { UnreadCount } from "@/lib/api/types";

const EVENT = "quoteflow:unread";

/** Tells the bell about a new count without re-rendering the page. */
export const announceUnread = (count: UnreadCount) => window.dispatchEvent(new CustomEvent(EVENT, { detail: count }));

export function onUnread(listen: (count: UnreadCount) => void) {
  const handler = (e: Event) => listen((e as CustomEvent<UnreadCount>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

/** null when it can't be read, for example after signing out. */
export async function readUnread(res: Response): Promise<UnreadCount | null> {
  const body: unknown = res.ok ? await res.json().catch(() => null) : null;
  return body && typeof (body as UnreadCount).unread === "number" ? (body as UnreadCount) : null;
}
