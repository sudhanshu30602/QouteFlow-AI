import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { ActivityEvents } from "@/features/activity/activity-list";
import { ActivityPages, readBefore } from "@/features/activity/pages";
import { attempt } from "@/lib/api/client";
import { getMe, getRfq, getRfqActivity } from "@/lib/api/queries";

export const metadata: Metadata = { title: "RFQ history" };

export default function RfqHistoryPage(props: PageProps<"/rfqs/[id]/history">) {
  return (
    <Suspense fallback={<Loading label="Loading history" />}>
      <History {...props} />
    </Suspense>
  );
}

async function History({ params, searchParams }: PageProps<"/rfqs/[id]/history">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const before = readBefore(query.before);
  const [{ data: rfq, error: rfqError }, { data, error }, { data: me }] = await Promise.all([
    attempt(getRfq(id)),
    attempt(getRfqActivity(id, { before })),
    attempt(getMe()),
  ]);
  if (rfqError?.status === 404 || rfqError?.code === "VALIDATION_ERROR") notFound();
  if (rfqError) return <Notice tone="error">{rfqError.message}</Notice>;
  return (
    <div className="grid gap-6">
      <Link href={`/rfqs/${id}`} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to the RFQ
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-balance">History: {rfq.customer.company ?? "Unknown customer"}</h1>
      {error ? (
        <Notice tone="error">{error.message}</Notice>
      ) : data.items.length ? (
        <ActivityEvents events={data.items} you={me?.id} />
      ) : (
        <p className="text-sm text-muted-foreground">Nothing recorded.</p>
      )}
      {data && <ActivityPages url={(b) => `/rfqs/${id}/history${b ? `?before=${b}` : ""}`} before={before} next={data.nextBefore} />}
    </div>
  );
}
