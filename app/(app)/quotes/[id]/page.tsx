import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { pdfUrl } from "@/features/quotes/format";
import { ApprovalHistory, ApprovalPanel } from "@/features/quotes/approval-panel";
import { NewVersionButton } from "@/features/quotes/new-version-button";
import { QuoteSending } from "@/features/quotes/quote-sending";
import { QuoteBuilder } from "@/features/quotes/quote-builder";
import { QuoteStatusBadge } from "@/features/quotes/status-badge";
import { QuoteView } from "@/features/quotes/quote-view";
import { formatDateTime } from "@/features/rfqs/format";
import { OUTCOMES } from "@/features/rfqs/pipeline-info";
import { attempt } from "@/lib/api/client";
import { getMe, getQuote, getQuoteCosts, getRfq, getSettings } from "@/lib/api/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Quote" };

export default function QuotePage({ params, searchParams }: PageProps<"/quotes/[id]">) {
  return (
    <>
      <Link href="/quotes" className="mb-6 inline-block text-sm text-muted-foreground hover:text-foreground">
        ← All quotes
      </Link>
      <Suspense fallback={<Loading label="Loading quote" />}>
        <Quote params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Quote({ params, searchParams }: Pick<PageProps<"/quotes/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const raw = (await searchParams).version;
  const version = typeof raw === "string" && /^\d{1,6}$/.test(raw) ? Number(raw) : undefined;
  const [{ data: quote, error }, settings, { data: me }] = await Promise.all([
    attempt(getQuote(id, version)),
    attempt(getSettings()),
    attempt(getMe()),
  ]);
  if (error?.status === 404 || error?.code === "VALIDATION_ERROR") notFound();
  if (error) return <Notice tone="error">{error.message}</Notice>;

  // The backend refuses changes while the RFQ is closed; if this lookup fails, it still does.
  const { data: rfq } = await attempt(getRfq(quote.rfqId));
  const outcome = rfq?.outcome?.result;

  const v = quote.current;
  const latest = quote.versions.at(-1)!;
  const isLatest = v.version === latest.version;
  const can = new Set(me?.membership?.permissions ?? []);
  const canEdit = can.has("editQuotes") && !outcome;
  // Shown to roles that may see costs; the backend refuses everyone else.
  const costs = can.has("viewCosts") ? await attempt(getQuoteCosts(id, v.version)) : null;
  const editable = isLatest && v.status === "draft" && canEdit;

  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {quote.number} · {v.customer.name ?? "Unknown customer"}
          </h1>
          <QuoteStatusBadge status={v.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          Version {v.version} · {v.status === "issued" && v.issuedAt ? `Issued ${formatDateTime(v.issuedAt)}` : `Last saved ${formatDateTime(v.updatedAt)}`}
          {" · "}
          <Link href={`/rfqs/${quote.rfqId}`} className="underline">
            Open RFQ
          </Link>
        </p>
        {quote.versions.length > 1 && (
          <nav aria-label="Versions" className="flex flex-wrap gap-1.5">
            {quote.versions.map((x) => (
              <Link
                key={x.version}
                href={`/quotes/${quote.id}?version=${x.version}`}
                aria-current={x.version === v.version ? "page" : undefined}
                className={cn(buttonVariants({ variant: x.version === v.version ? "secondary" : "ghost", size: "sm" }))}
              >
                v{x.version} {x.status === "issued" ? "" : x.status === "draft" ? "(draft)" : x.status === "approved" ? "(approved)" : "(waiting)"}
              </Link>
            ))}
          </nav>
        )}
      </header>

      {outcome && (
        <Notice tone="info" title={outcome === "closed" ? "This RFQ is closed" : `This RFQ is closed as ${OUTCOMES[outcome].toLowerCase()}`}>
          The quote can&apos;t be changed.{" "}
          <Link href={`/rfqs/${quote.rfqId}`} className="font-medium underline">
            Open the RFQ
          </Link>{" "}
          to see why or to reopen it.
        </Notice>
      )}
      {!isLatest && (
        <Notice tone="info">
          This is an older version, kept as it was.{" "}
          <Link href={`/quotes/${quote.id}`} className="font-medium underline">
            See the latest
          </Link>
        </Notice>
      )}
      {editable && quote.openQuestions.length > 0 && (
        <Notice tone="warning" title="The RFQ still has open questions for the customer">
          <ul className="mt-1 list-disc pl-5">
            {quote.openQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </Notice>
      )}

      {costs?.error && <Notice tone="warning">The margin couldn&apos;t be loaded: {costs.error.message}</Notice>}
      {editable ? (
        <QuoteBuilder key={v.updatedAt} quote={quote} costs={costs?.data ?? null} defaultTaxRate={settings.data?.defaultTaxRate ?? 0} />
      ) : (
        <>
          {isLatest && !outcome && (v.status === "pending_approval" || v.status === "approved") && (
            <ApprovalPanel
              key={v.updatedAt}
              quote={quote}
              canEdit={canEdit}
              canApprove={can.has("approveQuotes")}
              myUserId={me?.id ?? ""}
              isOwner={me?.membership?.role === "owner"}
            />
          )}
          <QuoteView quote={quote} costs={costs?.data ?? null} />
          <Suspense fallback={<Loading label="Loading emails" />}>
            <QuoteSending quoteId={quote.id} canSend={isLatest && v.status === "issued" && canEdit} />
          </Suspense>
          {v.status === "issued" && v.approval.history.length > 0 && (
            <section className="grid gap-3">
              <h2 className="text-base font-semibold">Approval</h2>
              <ApprovalHistory steps={v.approval.history} currency={v.currency} digits={v.pricingRules.minorDigits} />
            </section>
          )}
          {isLatest && v.status === "issued" && canEdit && <NewVersionButton quoteId={quote.id} />}
          {isLatest && v.status === "draft" && !canEdit && !outcome && (
            <p className="text-sm text-muted-foreground">This draft is being prepared. Your role can see it but not change it.</p>
          )}
        </>
      )}

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Document</h2>
          <a href={pdfUrl(quote.id, v.version)} download className={buttonVariants({ variant: "outline" })}>
            Download PDF
          </a>
        </div>
        {editable && <p className="text-sm text-muted-foreground">Shows the last saved draft, marked DRAFT. Save to update it.</p>}
        <iframe
          key={v.updatedAt}
          title={`${quote.number} version ${v.version} PDF`}
          src={pdfUrl(quote.id, v.version)}
          className="h-[48rem] w-full rounded-lg border bg-muted/30"
        />
      </section>
    </div>
  );
}
