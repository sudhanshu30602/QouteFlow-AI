import { Suspense, type ReactNode } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { ProductMatching } from "@/features/matching/product-matching";
import { RfqHistory } from "@/features/activity/rfq-history";
import { RfqFollowUps, RfqTimeline } from "@/features/followups/rfq-timeline";
import { RfqClarifications } from "@/features/clarifications/rfq-clarifications";
import { RfqCustomer } from "@/features/customers/rfq-customer";
import { RfqQuote } from "@/features/quotes/rfq-quote";
import type { RfqDetail, RfqItemValues, Span } from "@/lib/api/types";
import { formatDate, formatDateTime, formatNumber, sameText } from "./format";
import { AiRead, EditedTag } from "./edited";
import { SourceButton } from "./evidence";
import { OutcomeBadge, OverdueBadge, PriorityBadge } from "./pipeline-badges";
import { NewRfq } from "./new-rfq";
import { RfqForm } from "./rfq-form";
import { RfqPipeline } from "./rfq-pipeline";
import { RfqReview } from "./rfq-review";
import { StatusBadge } from "./status-badge";

/** About 300 items, from where an extraction can run out of time. Same as in the backend. */
const LONG_TEXT = 18_000;

export function RfqDetails({ rfq }: { rfq: RfqDetail }) {
  return (
    <div className="grid grid-cols-1 gap-8">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            {rfq.customer.company ?? "Unknown customer"}
          </h1>
          {rfq.outcome ? <OutcomeBadge outcome={rfq.outcome.result} /> : <StatusBadge status={rfq.status} />}
          {!rfq.outcome && <PriorityBadge priority={rfq.priority} />}
          {rfq.overdue && <OverdueBadge />}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {rfq.rfqReference && `${rfq.rfqReference} · `}Added {formatDateTime(rfq.createdAt)}
          {rfq.reviewedAt && ` · Confirmed ${formatDateTime(rfq.reviewedAt)}`}
        </p>
        {(rfq.status === "extracted" || rfq.status === "reviewed") && (
          <div className="mt-4">
            <Suspense fallback={<Loading label="Loading customer" />}>
              <RfqCustomer rfq={rfq} />
            </Suspense>
          </div>
        )}
        <div className="mt-4">
          <Suspense fallback={<Loading label="Loading planning" />}>
            <RfqPipeline rfq={rfq} />
          </Suspense>
        </div>
        {!rfq.outcome && (
          <div className="mt-4">
            <Suspense fallback={<Loading label="Loading follow-ups" />}>
              <RfqFollowUps rfqId={rfq.id} />
            </Suspense>
          </div>
        )}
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
        rfq.source.document && !rfq.sourceText ? (
          <section className="grid gap-4">
            <Notice tone="error" title="The document couldn't be read">
              {/* Only the reader's own verdict is shown; provider errors stay in the logs. */}
              {rfq.latestExtraction?.error?.startsWith("The document can't be read")
                ? `${rfq.latestExtraction.error}.`
                : "The AI service didn't respond."}{" "}
              The file is saved:{" "}
              <a href={`/rfqs/${rfq.id}/document`} target="_blank" rel="noopener" className="font-medium underline">
                {rfq.source.document.fileName}
              </a>
              .{!rfq.outcome && " Upload a sharper copy, or paste the text instead."}
            </Notice>
            {!rfq.outcome && <NewRfq />}
          </section>
        ) : (
          <section className="grid gap-4">
            <Notice tone="error" title="The details couldn't be extracted">
              The original text is saved.
              {!rfq.outcome &&
                (rfq.sourceText.length > LONG_TEXT
                  ? " It is very long, so the AI may have run out of time. Split it into parts of up to 300 items and add each one."
                  : " Trying again creates a new RFQ from it.")}
            </Notice>
            {rfq.outcome ? (
              <pre className="rounded-lg border bg-muted/30 px-4 py-3 font-sans text-sm leading-relaxed wrap-break-word whitespace-pre-wrap">
                {rfq.sourceText}
              </pre>
            ) : (
              <RfqForm initialText={rfq.sourceText} />
            )}
          </section>
        )
      ) : (
        rfq.status !== "extracting" && (
          <RfqReview rfq={rfq}>
            <ConfirmedValues rfq={rfq} />
          </RfqReview>
        )
      )}

      {(rfq.status === "extracted" || rfq.status === "reviewed") && (
        <Section title="Questions for the customer">
          <Suspense fallback={<Loading label="Loading questions" />}>
            <RfqClarifications rfq={rfq} />
          </Suspense>
        </Section>
      )}

      <Section title="Timeline">
        <Suspense fallback={<Loading label="Loading timeline" />}>
          <RfqTimeline rfqId={rfq.id} />
        </Suspense>
      </Section>

      <Section title="History">
        <Suspense fallback={<Loading label="Loading history" />}>
          <RfqHistory rfqId={rfq.id} />
        </Suspense>
      </Section>
    </div>
  );
}

/** Read-only view of a reviewed RFQ. Marks what a person changed after the AI read it. */
function ConfirmedValues({ rfq }: { rfq: RfqDetail }) {
  const ai = rfq.extracted;
  const source = rfq.evidence?.header;
  const keptIndexes = new Set(rfq.items.map((item) => item.extractedIndex));
  const removed = ai ? ai.items.filter((_, index) => !keptIndexes.has(index)) : [];
  const day = (value: string | null) => value && formatDate(value);
  return (
    <div className="grid grid-cols-1 gap-8">
      <Section title={`Items (${rfq.items.length})`}>
        <ItemsTable rfq={rfq} />
        {removed.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Removed items the AI read: {removed.map((item) => item.description).join("; ")}
          </p>
        )}
      </Section>

      {/* An RFQ closed before it was confirmed never got this far. */}
      {rfq.status === "reviewed" && (
        <Section title="Products">
          <Suspense fallback={<Loading label="Loading products" />}>
            <ProductMatching rfq={rfq} />
          </Suspense>
        </Section>
      )}

      <Section title="Quote">
        <Suspense fallback={<Loading label="Loading quote" />}>
          <RfqQuote rfq={rfq} />
        </Suspense>
      </Section>

      <Section title="Details">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <Detail label="Company" source={source?.company} value={rfq.customer.company} ai={ai && ai.customer.company} />
          <Detail label="Reference" source={source?.rfqReference} value={rfq.rfqReference} ai={ai && ai.rfqReference} />
          <Detail label="Contact" source={source?.contactName} value={rfq.customer.contactName} ai={ai && ai.customer.contactName} />
          <Detail label="Email" source={source?.email} value={rfq.customer.email} ai={ai && ai.customer.email} />
          <Detail label="Phone" source={source?.phone} value={rfq.customer.phone} ai={ai && ai.customer.phone} />
          <Detail label="Delivery date" source={source?.requestedDeliveryDate} value={day(rfq.requestedDeliveryDate)} ai={ai && day(ai.requestedDeliveryDate)} />
          <Detail label="Delivery location" source={source?.deliveryLocation} value={rfq.deliveryLocation} ai={ai && ai.deliveryLocation} />
          <Detail label="Currency" source={source?.currency} value={rfq.currency} ai={ai && ai.currency} />
          <Detail label="Payment terms" source={source?.paymentTerms} value={rfq.paymentTerms} ai={ai && ai.paymentTerms} />
          <Detail label="Notes" source={source?.notes} value={rfq.notes} ai={ai && ai.notes} />
        </dl>
      </Section>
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
function Detail({ label, value, ai, source }: { label: string; value: string | null; ai: string | null; source?: Span | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">
        {label} <SourceButton label={label} span={source} />
      </dt>
      <dd className="mt-0.5 text-sm wrap-break-word whitespace-pre-wrap">
        {value ?? <span className="text-muted-foreground italic">Not stated</span>}
        {!sameText(value, ai) && <AiRead value={ai} />}
      </dd>
    </div>
  );
}

function ItemsTable({ rfq }: { rfq: RfqDetail }) {
  const { items, currency, extracted } = rfq;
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
          {items.map((item, n) => {
            const evidence = item.extractedIndex === null ? undefined : rfq.evidence?.items[item.extractedIndex];
            const ai = item.extractedIndex === null ? undefined : extracted?.items[item.extractedIndex];
            const extras = (i: RfqItemValues) => [i.productCode, ...i.specs].filter(Boolean).join(" · ");
            return (
              <tr key={item.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">
                    {item.description} <SourceButton label={`item ${n + 1}`} span={evidence?.description} />
                  </p>
                  {ai && !sameText(ai.description, item.description) && <AiRead value={ai.description} />}
                  <p className="text-xs text-muted-foreground">{extras(item)}</p>
                  {ai && extras(ai) !== extras(item) && <AiRead value={extras(ai) || null} />}
                  {item.extractedIndex === null && <EditedTag>Added by hand</EditedTag>}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {item.quantity !== null && formatNumber(item.quantity)}
                  <span className="block">
                    <SourceButton label={`quantity of item ${n + 1}`} span={evidence?.quantity} />
                  </span>
                  {ai && ai.quantity !== item.quantity && (
                    <AiRead value={ai.quantity === null ? null : formatNumber(ai.quantity)} />
                  )}
                </td>
                <td className="px-4 py-3">
                  {item.unit}
                  {ai && !sameText(ai.unit, item.unit) && <AiRead value={ai.unit} />}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {item.targetPrice === null ? "–" : formatNumber(item.targetPrice)}
                  {ai && ai.targetPrice !== item.targetPrice && (
                    <AiRead value={ai.targetPrice === null ? null : formatNumber(ai.targetPrice)} />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
