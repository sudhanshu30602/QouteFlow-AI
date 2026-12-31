import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { ActivityPages, readBefore } from "@/features/activity/pages";
import { MarkAllRead, NotificationItems } from "@/features/notifications/notification-list";
import { attempt } from "@/lib/api/client";
import { getNotifications } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage({ searchParams }: PageProps<"/notifications">) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <Link href="/notifications/settings" className="text-sm underline underline-offset-2">
          Choose what you get
        </Link>
      </div>
      <Suspense fallback={<Loading label="Loading notifications" />}>
        <Notifications searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Notifications({ searchParams }: Pick<PageProps<"/notifications">, "searchParams">) {
  const params = await searchParams;
  // Anything unknown in the URL is ignored instead of failing the page.
  const unread = params.view === "unread";
  const before = readBefore(params.before);
  const { data, error } = await attempt(getNotifications({ unread, before }));
  if (error) return <Notice tone="error">{error.message}</Notice>;

  const url = (onlyUnread: boolean, b?: number) => {
    const query = new URLSearchParams({ ...(onlyUnread && { view: "unread" }), ...(b && { before: String(b) }) });
    return query.size ? `/notifications?${query}` : "/notifications";
  };
  const newest = data.items[0]?.id;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <nav aria-label="Notification views" className="flex gap-1">
          {[false, true].map((v) => (
            <Link
              key={String(v)}
              href={url(v)}
              aria-current={v === unread ? "page" : undefined}
              className={buttonVariants({ variant: v === unread ? "outline" : "ghost" })}
            >
              {v ? `Unread (${data.unread})` : "All"}
            </Link>
          ))}
        </nav>
        {/* Only on the first page, where the newest one is on screen. */}
        {data.unread > 0 && newest && !before && <MarkAllRead upTo={newest} />}
      </div>
      {data.items.length ? (
        <NotificationItems items={data.items} />
      ) : (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <p className="font-medium">{unread ? "You've read everything" : "No notifications yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Work given to you, approvals and due dates show here.</p>
        </div>
      )}
      <ActivityPages url={(b) => url(unread, b)} before={before} next={data.nextBefore} older="Older notifications" />
    </div>
  );
}
