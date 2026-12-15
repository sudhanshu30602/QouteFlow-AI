import type { ReactNode } from "react";
import { Notice } from "@/components/ui/notice";
import type { RfqDetail, RfqItem } from "@/lib/api/types";
import { formatDate, formatDateTime, formatNumber } from "./format";
import { RfqForm } from "./rfq-form";
import { StatusBadge } from "./status-badge";

export function RfqDetails({ rfq }: { rfq: RfqDetail }) {
  return (
    <div className="grid grid-cols-1 gap-8">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            {rfq.customer.company ?? "Unknown customer"}
          </h1>
          <StatusBadge status={rfq.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {rfq.rfqReference && `${rfq.rfqReference} · `}Added {formatDateTime(rfq.createdAt)}
        </p>
      </header>

      {rfq.injectionSuspected && (
        <Notice tone="warning" title="This RFQ contains instructions aimed at the AI">
          They were ignored, but compare the details with the original text before you quote.
        </Notice>
      )}

      {rfq.status === "extracting" && (
        <Notice tone="info">Extraction is still running. Reload this page in a moment.</Notice>
      )}

      {rfq.status === "extraction_failed" ? (
        <section className="grid gap-4">
          <Notice tone="error" title="The details couldn't be extracted">
            The original text is saved. Trying again creates a new RFQ from it.
          </Notice>
          <RfqForm initialText={rfq.sourceText} />
        </section>
      ) : (
        <>
          {rfq.missingInfo.length > 0 && (
            <Section title="Ask the customer">
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {rfq.missingInfo.map((question, i) => (
                  <li key={i}>{question}</li>
                ))}
              </ul>
            </Section>
          )}

          <Section title={`Items (${rfq.items.length})`}>
            {rfq.items.length ? (
              <ItemsTable items={rfq.items} currency={rfq.currency} />
            ) : (
              <p className="text-sm text-muted-foreground">No items were found in this RFQ.</p>
            )}
          </Section>

          <Section title="Details">
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <Detail label="Contact" value={rfq.customer.contactName} />
              <Detail label="Email" value={rfq.customer.email} />
              <Detail label="Phone" value={rfq.customer.phone} />
              <Detail
                label="Delivery date"
                value={rfq.requestedDeliveryDate && formatDate(rfq.requestedDeliveryDate)}
              />
              <Detail label="Delivery location" value={rfq.deliveryLocation} />
              <Detail label="Currency" value={rfq.currency} />
              <Detail label="Payment terms" value={rfq.paymentTerms} />
              <Detail label="Notes" value={rfq.notes} />
            </dl>
          </Section>

          <details className="rounded-lg border">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Original text</summary>
            <pre className="border-t px-4 py-3 font-sans text-sm leading-relaxed wrap-break-word whitespace-pre-wrap">
              {rfq.sourceText}
            </pre>
          </details>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Says so when a value is missing: the extractor leaves unknowns empty instead of guessing. */
function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm wrap-break-word">
        {value ?? <span className="text-muted-foreground italic">Not stated</span>}
      </dd>
    </div>
  );
}

function ItemsTable({ items, currency }: { items: RfqItem[]; currency: string | null }) {
  const missing = <span className="text-muted-foreground italic">Not stated</span>;
  return (
    <div className="overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label="Items">
      <table className="w-full min-w-xl text-left text-sm">
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">Item</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Quantity</th>
            <th scope="col" className="px-4 py-2 font-medium">Unit</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              Target price{currency && ` (${currency})`}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((item) => (
            <tr key={item.id} className="align-top">
              <td className="px-4 py-3">
                <p className="font-medium">{item.description}</p>
                <p className="text-xs text-muted-foreground">
                  {[item.productCode, ...item.specs].filter(Boolean).join(" · ")}
                </p>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {item.quantity === null ? missing : formatNumber(item.quantity)}
              </td>
              <td className="px-4 py-3">{item.unit ?? missing}</td>
              <td className="px-4 py-3 text-right tabular-nums">
                {item.targetPrice === null ? "–" : formatNumber(item.targetPrice)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
