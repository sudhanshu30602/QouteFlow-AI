import type { Metadata } from "next";
import { IfCan } from "@/components/if-can";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/features/rfqs/format";
import { StatusBadge } from "@/features/rfqs/status-badge";
import { attempt } from "@/lib/api/client";
import { getRfqs } from "@/lib/api/queries";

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
  const { cursor } = await searchParams;
  const { data, error } = await attempt(getRfqs(typeof cursor === "string" ? cursor : undefined));
  if (error) return <Notice tone="error">{error.message}</Notice>;

  if (!data.items.length) {
    return (
      <div className="rounded-lg border border-dashed px-6 py-16 text-center">
        <p className="font-medium">No RFQs yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste a customer&apos;s email to pull out the items, quantities and delivery details.
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y rounded-lg border">
        {data.items.map((rfq) => (
          <li key={rfq.id}>
            <Link
              href={`/rfqs/${rfq.id}`}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {rfq.linkedCustomer?.name ?? rfq.customerCompany ?? "Unknown customer"}
                  {!rfq.linkedCustomer && rfq.status !== "extraction_failed" && rfq.status !== "extracting" && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">Not linked to a customer</span>
                  )}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {rfq.rfqReference && `${rfq.rfqReference} · `}
                  {rfq.itemCount} {rfq.itemCount === 1 ? "item" : "items"} · {formatDateTime(rfq.createdAt)}
                </span>
              </span>
              <StatusBadge status={rfq.status} />
            </Link>
          </li>
        ))}
      </ul>
      {data.nextCursor && (
        <Link
          href={`/rfqs?${new URLSearchParams({ cursor: data.nextCursor })}`}
          className={buttonVariants({ variant: "outline", className: "mt-4" })}
        >
          Older RFQs
        </Link>
      )}
    </>
  );
}
