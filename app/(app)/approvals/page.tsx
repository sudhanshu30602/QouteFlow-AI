import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { formatMoney } from "@/features/quotes/format";
import { formatDateTime } from "@/features/rfqs/format";
import { attempt } from "@/lib/api/client";
import { getApprovals } from "@/lib/api/queries";

const currencyDigits = (currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;

export const metadata: Metadata = { title: "Approvals" };

export default function ApprovalsPage() {
  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Approvals</h1>
      <p className="mb-6 text-sm text-muted-foreground">Quotes waiting for a decision, oldest first.</p>
      <Suspense fallback={<Loading label="Loading approvals" />}>
        <Queue />
      </Suspense>
    </>
  );
}

async function Queue() {
  const { data, error } = await attempt(getApprovals());
  if (error) return <Notice tone="error">{error.message}</Notice>;
  if (!data.items.length) return <p className="text-sm text-muted-foreground">Nothing is waiting for approval.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[44rem] text-sm">
        <thead className="bg-muted/40 text-left text-muted-foreground">
          <tr>
            <th className="px-4 py-2 font-medium">Quote</th>
            <th className="px-4 py-2 font-medium">Why</th>
            <th className="px-4 py-2 text-right font-medium">Total</th>
            <th className="px-4 py-2 font-medium">Asked by</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((a) => (
            <tr key={a.quoteId} className="border-t align-top">
              <td className="px-4 py-2.5">
                <Link href={`/quotes/${a.quoteId}`} className="font-medium underline-offset-2 hover:underline">
                  {a.number} · v{a.version}
                </Link>
                <span className="block text-muted-foreground">{a.customerCompany ?? "Unknown customer"}</span>
              </td>
              <td className="px-4 py-2.5">
                <ul className="list-disc pl-4">
                  {a.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">{formatMoney(a.grandTotal, a.currency, currencyDigits(a.currency))}</td>
              <td className="px-4 py-2.5">
                {a.submittedBy ?? "Someone"}
                <span className="block text-muted-foreground">{formatDateTime(a.submittedAt)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
