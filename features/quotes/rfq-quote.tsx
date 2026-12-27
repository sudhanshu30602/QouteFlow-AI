import Link from "next/link";
import { IfCan } from "@/components/if-can";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { attempt } from "@/lib/api/client";
import { getQuotes } from "@/lib/api/queries";
import type { RfqDetail } from "@/lib/api/types";
import { CreateQuoteButton } from "./create-quote-button";
import { QuoteStatusBadge } from "./status-badge";

/** The RFQ's quote, or the button that creates it. */
export async function RfqQuote({ rfq }: { rfq: RfqDetail }) {
  if (rfq.status !== "reviewed" && !rfq.outcome) {
    return <p className="text-sm text-muted-foreground">Confirm the details and choose products first.</p>;
  }
  const { data, error } = await attempt(getQuotes(rfq.id));
  if (error) return <Notice tone="error">{error.message}</Notice>;
  const quote = data.items[0];
  if (!quote && rfq.outcome) return <p className="text-sm text-muted-foreground">No quote was created.</p>;
  if (!quote) {
    return (
      <IfCan permission="editQuotes">
        <CreateQuoteButton rfqId={rfq.id} />
      </IfCan>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="font-medium">
        {quote.number} · version {quote.version}
      </span>
      <QuoteStatusBadge status={quote.status} />
      <Link href={`/quotes/${quote.id}`} className={buttonVariants({ variant: "outline" })}>
        Open quote
      </Link>
    </div>
  );
}
