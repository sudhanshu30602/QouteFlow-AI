import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IfCan } from "@/components/if-can";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { ArchiveButton } from "@/features/customers/archive-button";
import { formatMoney } from "@/features/quotes/format";
import { QuoteStatusBadge } from "@/features/quotes/status-badge";
import { formatDateTime } from "@/features/rfqs/format";
import { StatusBadge } from "@/features/rfqs/status-badge";
import { attempt } from "@/lib/api/client";
import { getCustomer } from "@/lib/api/queries";
import type { CustomerDetail } from "@/lib/api/types";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  return (
    <>
      <Link href="/customers" className="mb-6 inline-block text-sm text-muted-foreground hover:text-foreground">
        ← All customers
      </Link>
      <Suspense fallback={<Loading label="Loading customer" />}>
        <Customer params={params} />
      </Suspense>
    </>
  );
}

const currencyDigits = (currency: string) => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
};

async function Customer({ params }: Pick<PageProps<"/customers/[id]">, "params">) {
  const { data: c, error } = await attempt(getCustomer((await params).id));
  if (error?.status === 404 || error?.code === "VALIDATION_ERROR") notFound();
  if (error) return <Notice tone="error">{error.message}</Notice>;

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">{c.name}</h1>
            {c.archived && (
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Archived</span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Added {formatDateTime(c.createdAt)} · {c.rfqCount} {c.rfqCount === 1 ? "RFQ" : "RFQs"}
          </p>
        </div>
        <IfCan permission="editCustomers">
          <div className="flex items-start gap-2">
            <Link href={`/customers/${c.id}/edit`} className={buttonVariants({ variant: "outline", size: "lg" })}>
              Edit
            </Link>
            <ArchiveButton id={c.id} archived={c.archived} />
          </div>
        </IfCan>
      </header>

      {c.archived && (
        <Notice tone="info">
          Archived: it can&apos;t be linked to new RFQs. RFQs and quotes that already use it are unchanged.
        </Notice>
      )}

      <section>
        <h2 className="mb-3 text-base font-semibold">Details</h2>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <Detail label="Contact" value={c.contactName} />
          <Detail label="Email" value={c.email} />
          <Detail label="Phone" value={c.phone} />
          <Detail label="Tax ID" value={c.taxId} />
          <Detail label="Address" value={c.address} />
          <Detail label="Notes" value={c.notes} />
        </dl>
      </section>

      <section>
        <h2 className="mb-3 text-base font-semibold">RFQs and quotes</h2>
        <History rfqs={c.rfqs} />
      </section>
    </div>
  );
}

function History({ rfqs }: { rfqs: CustomerDetail["rfqs"] }) {
  if (!rfqs.length) {
    return (
      <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
        No RFQs linked yet. Open an RFQ and choose this customer to link it.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label="RFQs and quotes">
      <table className="w-full min-w-2xl text-left text-sm">
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">RFQ</th>
            <th scope="col" className="px-4 py-2 font-medium">Status</th>
            <th scope="col" className="px-4 py-2 font-medium">Quote</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rfqs.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="px-4 py-3">
                <Link href={`/rfqs/${r.id}`} className="font-medium underline-offset-4 hover:underline">
                  {r.rfqReference ?? "No reference"}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {r.itemCount} {r.itemCount === 1 ? "item" : "items"} · {formatDateTime(r.createdAt)}
                </p>
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={r.status} />
              </td>
              <td className="px-4 py-3">
                {r.quote ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <Link href={`/quotes/${r.quote.id}`} className="font-medium underline-offset-4 hover:underline">
                      {r.quote.number}
                    </Link>
                    <span className="text-xs text-muted-foreground">v{r.quote.version}</span>
                    <QuoteStatusBadge status={r.quote.status} />
                  </span>
                ) : (
                  <span className="text-muted-foreground italic">No quote</span>
                )}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                {r.quote ? formatMoney(r.quote.grandTotal, r.quote.currency, currencyDigits(r.quote.currency)) : "–"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm wrap-break-word whitespace-pre-wrap">
        {value ?? <span className="text-muted-foreground italic">Not set</span>}
      </dd>
    </div>
  );
}
