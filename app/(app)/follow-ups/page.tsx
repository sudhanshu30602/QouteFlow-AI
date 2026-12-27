import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { FollowUpRow } from "@/features/followups/follow-up-row";
import { assignablePeople } from "@/features/followups/people";
import { attempt } from "@/lib/api/client";
import { getFollowUps, getMe, getTeam } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Follow-ups" };

export default function FollowUpsPage({ searchParams }: PageProps<"/follow-ups">) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Follow-ups</h1>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const VIEWS = ["open", "overdue", "today", "upcoming", "done"] as const;
type View = (typeof VIEWS)[number];
const EMPTY: Record<View, string> = {
  open: "No open follow-ups",
  overdue: "Nothing is overdue",
  today: "Nothing is due today",
  upcoming: "Nothing is coming up",
  done: "No completed follow-ups yet",
};
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const url = (view: View, who?: string, cursor?: string) => {
  const params = new URLSearchParams({ ...(view !== "open" && { view }), ...(who && { who }), ...(cursor && { cursor }) });
  return params.size ? `/follow-ups?${params}` : "/follow-ups";
};

async function List({ searchParams }: Pick<PageProps<"/follow-ups">, "searchParams">) {
  const params = await searchParams;
  // Anything unknown in the URL is ignored instead of failing the page.
  const view = VIEWS.find((v) => v === params.view) ?? "open";
  const who = typeof params.who === "string" && (params.who === "me" || UUID.test(params.who)) ? params.who : undefined;
  const cursor = typeof params.cursor === "string" && params.cursor ? params.cursor : undefined;
  const [{ data, error }, { data: me }, { data: team }] = await Promise.all([
    attempt(getFollowUps({ view, assignee: who, cursor })),
    attempt(getMe()),
    attempt(getTeam()),
  ]);
  if (error) return <Notice tone="error">{error.message}</Notice>;

  const { overdue, today, upcoming } = data.counts;
  const labels: Record<View, string> = {
    open: `All open (${overdue + today + upcoming})`,
    overdue: `Overdue (${overdue})`,
    today: `Today (${today})`,
    upcoming: `Upcoming (${upcoming})`,
    done: "Done",
  };
  const people = me?.membership?.permissions.includes("editRfqs") ? assignablePeople(me, team) : undefined;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Follow-up views" className="flex flex-wrap gap-1">
          {VIEWS.map((v) => (
            <Link
              key={v}
              href={url(v, who)}
              aria-current={v === view ? "page" : undefined}
              className={buttonVariants({ variant: v === view ? "outline" : "ghost" })}
            >
              {labels[v]}
            </Link>
          ))}
        </nav>
        <Form action="/follow-ups" className="flex gap-2">
          {view !== "open" && <input type="hidden" name="view" value={view} />}
          <Select key={who} name="who" aria-label="Whose follow-ups" defaultValue={who ?? ""} className="w-48">
            <option value="">Everyone</option>
            <option value="me">You</option>
            {team?.members
              .filter((m) => !m.isYou)
              .map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.email ?? "Unknown email"}
                </option>
              ))}
          </Select>
          <Button type="submit" variant="outline" size="lg">
            Show
          </Button>
        </Form>
      </div>
      {data.items.length ? (
        <ul aria-label="Follow-ups" className="divide-y rounded-lg border">
          {data.items.map((f) => (
            <FollowUpRow key={f.id} followUp={f} you={me?.id ?? ""} people={people} showRfq />
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <p className="font-medium">{EMPTY[view]}</p>
          <p className="mt-1 text-sm text-muted-foreground">Plan follow-ups on an RFQ&apos;s page.</p>
        </div>
      )}
      <div className="flex gap-2">
        {cursor && (
          <Link href={url(view, who)} className={buttonVariants({ variant: "ghost" })}>
            Back to the start
          </Link>
        )}
        {data.nextCursor && (
          <Link href={url(view, who, data.nextCursor)} className={buttonVariants({ variant: "outline" })}>
            More follow-ups
          </Link>
        )}
      </div>
    </div>
  );
}
