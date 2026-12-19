import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { formatMoney } from "@/features/quotes/format";
import { QuoteStatusBadge } from "@/features/quotes/status-badge";
import { formatDateTime } from "@/features/rfqs/format";
import { attempt } from "@/lib/api/client";
import { getQuotes } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Quotes" };

export default function QuotesPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Quotes</h1>
      <Suspense fallback={<Loading label="Loading quotes" />}>
        <QuoteTable />
      </Suspense>
    </>
  );
}

const digits = (currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;

async function QuoteTable() {
  const { data, error } = await attempt(getQuotes());
  if (error) return <Notice tone="error">{error.message}</Notice>;
  if (!data.items.length) {
    return (
      <Notice tone="info">
        No quotes yet. Open a confirmed <Link href="/rfqs" className="underline">RFQ</Link>, choose its products, then
        create a quote.
      </Notice>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left text-muted-foreground">
          <tr>
            <th className="px-4 py-2 font-medium">Quote</th>
            <th className="px-4 py-2 font-medium">Customer</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 text-right font-medium">Total</th>
            <th className="px-4 py-2 font-medium">Changed</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((q) => (
            <tr key={q.id} className="border-t">
              <td className="px-4 py-2.5">
                <Link href={`/quotes/${q.id}`} className="font-medium hover:underline">
                  {q.number}
                </Link>{" "}
                <span className="text-muted-foreground">v{q.version}</span>
              </td>
              <td className="px-4 py-2.5">{q.customerCompany ?? "Unknown customer"}</td>
              <td className="px-4 py-2.5">
                <QuoteStatusBadge status={q.status} />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">{formatMoney(q.grandTotal, q.currency, digits(q.currency))}</td>
              <td className="px-4 py-2.5 text-muted-foreground">{formatDateTime(q.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
