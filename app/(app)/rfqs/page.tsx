import type { Metadata } from "next";
import { IfCan } from "@/components/if-can";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDateTime } from "@/features/rfqs/format";
import { OutcomeBadge, OverdueBadge, PriorityBadge } from "@/features/rfqs/pipeline-badges";
import { listUrl, readListQuery } from "@/features/rfqs/pipeline-info";
import { isFiltered, RfqFilters } from "@/features/rfqs/rfq-filters";
import { StatusBadge } from "@/features/rfqs/status-badge";
import { attempt } from "@/lib/api/client";
import { getRfqs, getTeam } from "@/lib/api/queries";
import type { RfqListQuery, RfqSummary } from "@/lib/api/types";

export const metadata: Metadata = { title: "RFQs" };

export default function RfqsPage({ searchParams }: PageProps<"/rfqs">) {
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">RFQs</h1>
        <IfCan permission="editRfqs">
          <Link href="/rfqs/new" className={buttonVariants({ size: "lg" })}>
            New RFQ
          </Link>
        </IfCan>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: Pick<PageProps<"/rfqs">, "searchParams">) {
  const query = readListQuery(await searchParams);
  const [{ data, error }, { data: team }] = await Promise.all([attempt(getRfqs(query)), attempt(getTeam())]);
  const you = team?.members.find((m) => m.isYou)?.userId;

  return (
    <div className="grid gap-4">
      <RfqFilters query={query} members={team?.members ?? []} />
      {error ? (
        <Notice tone="error">{error.message}</Notice>
      ) : !data.items.length ? (
        <Empty query={query} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {data.items.map((rfq) => (
            <Row key={rfq.id} rfq={rfq} you={you} />
          ))}
        </ul>
      )}
      {(query.cursor || data?.nextCursor) && (
        <div className="flex gap-2">
          {query.cursor && (
            <Link href={listUrl({ ...query, cursor: undefined })} className={buttonVariants({ variant: "ghost" })}>
              Back to the start
            </Link>
          )}
          {data?.nextCursor && (
            <Link href={listUrl({ ...query, cursor: data.nextCursor })} className={buttonVariants({ variant: "outline" })}>
              More RFQs
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function Empty({ query }: { query: RfqListQuery }) {
  const [title, hint] = isFiltered(query)
    ? ["No RFQs match these filters", "Clear a filter, or look in another view."]
    : query.state === "closed"
      ? ["No closed RFQs", "RFQs you close as won, lost or cancelled are kept here."]
      : [
          query.state === "open" ? "No open RFQs" : "No RFQs yet",
          "Paste a customer's email to pull out the items, quantities and delivery details.",
        ];
  return (
    <div className="rounded-lg border border-dashed px-6 py-16 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}

function Row({ rfq, you }: { rfq: RfqSummary; you: string | undefined }) {
  const { owner } = rfq;
  return (
    <li>
      <Link
        href={`/rfqs/${rfq.id}`}
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">
            {rfq.linkedCustomer?.name ?? rfq.customerCompany ?? "Unknown customer"}
            {!rfq.linkedCustomer && !rfq.outcome && rfq.status !== "extraction_failed" && rfq.status !== "extracting" && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">Not linked to a customer</span>
            )}
          </span>
          <span className="block text-xs text-muted-foreground">
            {rfq.rfqReference && `${rfq.rfqReference} · `}
            {rfq.itemCount} {rfq.itemCount === 1 ? "item" : "items"} · {formatDateTime(rfq.createdAt)}
          </span>
          <span className="block text-xs text-muted-foreground">
            {owner ? (owner.id === you ? "You" : (owner.email ?? "Unknown email")) : "Unassigned"}
            {rfq.dueDate && ` · Quote due ${formatDate(rfq.dueDate)}`}
            {rfq.nextFollowUp && !rfq.outcome && ` · Follow-up due ${formatDate(rfq.nextFollowUp)}`}
          </span>
        </span>
        <span className="flex flex-wrap gap-1.5">
          {rfq.overdue && <OverdueBadge />}
          {!rfq.outcome && <PriorityBadge priority={rfq.priority} />}
          {rfq.outcome ? <OutcomeBadge outcome={rfq.outcome} /> : <StatusBadge status={rfq.status} />}
        </span>
      </Link>
    </li>
  );
}
