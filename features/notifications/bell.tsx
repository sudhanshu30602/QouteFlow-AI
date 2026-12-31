"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { UnreadCount } from "@/lib/api/types";
import { onUnread, readUnread } from "./unread";

const EVERY_MS = 60_000;

/**
 * Header link with the unread count. The layout doesn't render again on navigation, so the count is checked
 * every minute and when the person comes back to the tab. Only this number updates: open forms aren't touched.
 */
export function NotificationBell({ latest }: { latest: UnreadCount | null }) {
  // `latest` is a new object each time the server renders, which makes a count polled before that outdated.
  const [polled, setPolled] = useState<{ since: UnreadCount | null; count: UnreadCount }>();
  const unread = (polled?.since === latest ? polled.count : latest)?.unread ?? 0;

  useEffect(() => {
    let active = true;
    const set = (count: UnreadCount) => active && setPolled({ since: latest, count });
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      // Offline or signed out: keep the last count.
      const count = await fetch("/notifications/unread", { redirect: "error" }).then(readUnread, () => null);
      if (count) set(count);
    };
    const timer = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    const stop = onUnread(set);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      stop();
    };
  }, [latest]);

  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-muted"
    >
      <Bell aria-hidden className="size-4" />
      {unread > 0 && (
        <span aria-hidden className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[0.625rem] leading-4 font-medium text-primary-foreground">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
