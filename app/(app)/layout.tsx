import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { NotificationBell } from "@/features/notifications/bell";
import { attempt } from "@/lib/api/client";
import { getApprovals, getFollowUps, getMe, getUnreadCount } from "@/lib/api/queries";
import { ROLE_INFO } from "@/features/team/roles";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
          <Link href="/dashboard" className="text-sm font-semibold tracking-tight">
            QuoteFlow
          </Link>
          <Suspense fallback={<nav aria-label="Main" className="flex gap-3 text-sm" />}>
            <MainNav />
          </Suspense>
          <span className="min-w-0 flex-1 truncate text-right text-sm text-muted-foreground">
            <Suspense>
              <WorkspaceName />
            </Suspense>
          </span>
          <Suspense>
            <Notifications />
          </Suspense>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}

async function WorkspaceName() {
  const { data: me } = await attempt(getMe());
  const m = me?.membership;
  if (!m) return null; // pages report errors themselves
  return `${m.organization.name} · ${ROLE_INFO[m.role].label}`;
}

async function Notifications() {
  const { data } = await attempt(getUnreadCount());
  return <NotificationBell latest={data} />;
}

/** Links follow the member's role; the backend refuses anything the role can't do anyway. */
async function MainNav() {
  const { data: me } = await attempt(getMe());
  const can = new Set(me?.membership?.permissions ?? []);
  const [approvals, mine] = await Promise.all([
    can.has("approveQuotes") ? attempt(getApprovals()) : null,
    can.has("editRfqs") ? attempt(getFollowUps({ view: "overdue", assignee: "me", limit: 1 })) : null,
  ]);
  const pending = approvals?.data?.items.length ?? 0;
  const overdue = mine?.data?.counts.overdue ?? 0;
  const links: [string, string, boolean][] = [
    ["/dashboard", "Dashboard", true],
    ["/rfqs", "RFQs", true],
    ["/follow-ups", overdue ? `Follow-ups (${overdue} overdue)` : "Follow-ups", true],
    ["/customers", "Customers", true],
    ["/products", "Products", true],
    ["/quotes", "Quotes", true],
    ["/approvals", pending ? `Approvals (${pending})` : "Approvals", can.has("approveQuotes")],
    ["/ai-usage", "AI usage", true],
    ["/team", "Team", true],
    ["/activity", "Activity", can.has("viewActivity")],
    ["/settings", "Settings", can.has("manageSettings")],
  ];
  return (
    // Scrolls inside the header on narrow screens, so the page itself never gets wider than the screen.
    <nav aria-label="Main" className="flex min-w-0 gap-3 overflow-x-auto py-2 text-sm whitespace-nowrap">
      {links
        .filter(([, , show]) => show)
        .map(([href, label]) => (
          <Link key={href} href={href} className="hover:underline">
            {label}
          </Link>
        ))}
    </nav>
  );
}
