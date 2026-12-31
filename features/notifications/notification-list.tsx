"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { formatDateTime } from "@/features/rfqs/format";
import { useAction } from "@/features/rfqs/use-action";
import type { AppNotification } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { markAllRead, setRead } from "./actions";
import { describe } from "./describe";
import { announceUnread, readUnread } from "./unread";

export function NotificationItems({ items }: { items: AppNotification[] }) {
  return (
    <ul aria-label="Notifications" className="divide-y rounded-lg border">
      {items.map((n) => (
        <Row key={n.id} notification={n} />
      ))}
    </ul>
  );
}

function Row({ notification: n }: { notification: AppNotification }) {
  const { pending, error, run } = useAction();
  // Opening marks it read in the background; fresh data from the server replaces this.
  const [opened, setOpened] = useState<AppNotification>();
  const read = n.read || opened === n;
  const { text, facts, href } = describe(n);
  const open = async () => {
    if (read) return;
    setOpened(n);
    // Not a server action: those run one at a time and would hold up the navigation.
    const count = await fetch(`/notifications/${n.id}/opened`, { method: "POST", keepalive: true, redirect: "error" }).then(readUnread, () => null);
    if (count) announceUnread(count);
  };
  return (
    <li className={cn("grid gap-2 px-4 py-3 text-sm", !read && "bg-muted/60")}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="wrap-anywhere">
            {!read && <span className="mr-2 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">New</span>}
            <Link href={href} onClick={open} className={cn("underline-offset-2 hover:underline", !read && "font-medium")}>
              {text}
            </Link>
          </p>
          <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">{[...facts, formatDateTime(n.at)].join(" · ")}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          aria-label={`Mark as ${read ? "unread" : "read"}: ${text}`}
          onClick={() => run(() => setRead(n.id, !read))}
        >
          {read ? "Mark as unread" : "Mark as read"}
        </Button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </li>
  );
}

export function MarkAllRead({ upTo }: { upTo: number }) {
  const { pending, error, run } = useAction();
  return (
    <div className="grid justify-items-end gap-2">
      <Button variant="outline" disabled={pending} onClick={() => run(() => markAllRead(upTo))}>
        {pending ? "Marking…" : "Mark all as read"}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
