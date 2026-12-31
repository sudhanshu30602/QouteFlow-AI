import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IfCan } from "@/components/if-can";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Loading, Skeleton } from "@/components/ui/skeleton";
import { ActivityEvents } from "@/features/activity/activity-list";
import { Overview } from "@/features/dashboard/overview";
import { attempt } from "@/lib/api/client";
import { getActivity, getDashboard, getMe } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <IfCan permission="editRfqs">
          <Link href="/rfqs/new" className={buttonVariants({ size: "lg" })}>
            New RFQ
          </Link>
        </IfCan>
      </div>
      <div className="grid gap-10">
        <Suspense fallback={<Loading label="Loading the dashboard" />}>
          <Numbers />
        </Suspense>
        <IfCan permission="viewActivity">
          <Suspense fallback={<Skeleton className="h-48" />}>
            <RecentActivity />
          </Suspense>
        </IfCan>
      </div>
    </>
  );
}

async function Numbers() {
  const [{ data, error }, { data: me }] = await Promise.all([attempt(getDashboard()), attempt(getMe())]);
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return <Overview data={data} permissions={me?.membership?.permissions ?? []} />;
}

async function RecentActivity() {
  const [{ data, error }, { data: me }] = await Promise.all([attempt(getActivity({ limit: 5 })), attempt(getMe())]);
  return (
    <section aria-labelledby="recent-activity" className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="recent-activity" className="text-base font-semibold">Recent activity</h2>
        <Link href="/activity" className="text-sm underline underline-offset-2">
          All activity
        </Link>
      </div>
      {error ? (
        <Notice tone="error">{error.message}</Notice>
      ) : data.items.length ? (
        <ActivityEvents events={data.items} you={me?.id} showEntity />
      ) : (
        <p className="text-sm text-muted-foreground">No activity yet.</p>
      )}
    </section>
  );
}
