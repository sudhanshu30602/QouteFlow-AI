import { Notice } from "@/components/ui/notice";
import { attempt } from "@/lib/api/client";
import { getQuoteEmails } from "@/lib/api/queries";
import type { QuoteEmail } from "@/lib/api/types";
import { formatDateTime } from "@/features/rfqs/format";
import { cn } from "@/lib/utils";
import { pdfUrl } from "./format";
import { RetryEmail, SendForm } from "./send-form";

const STATUS: Record<QuoteEmail["status"], [string, string]> = {
  sent: ["Sent", "border-emerald-300 bg-emerald-50 text-emerald-900"],
  demo: ["Demo, not sent", "border-amber-300 bg-amber-50 text-amber-900"],
  failed: ["Failed", "border-destructive/30 bg-destructive/5 text-destructive"],
  sending: ["Sending", "border-border bg-muted text-muted-foreground"],
};

/** Emailing the quote and what was emailed before. `canSend`: this is the latest version and the person may send it. */
export async function QuoteSending({ quoteId, canSend }: { quoteId: string; canSend: boolean }) {
  const { data, error } = await attempt(getQuoteEmails(quoteId));
  if (error) return <Notice tone="error">{error.message}</Notice>;
  if (!canSend && !data.items.length) return null;
  return (
    <section aria-label="Email to the customer" className="grid gap-4 rounded-lg border p-5">
      <h2 className="text-base font-semibold">Email to the customer</h2>
      {canSend &&
        (data.draft ? (
          <SendForm
            quoteId={quoteId}
            draft={data.draft}
            demo={data.mode === "demo"}
            from={data.from}
            replyTo={data.replyTo}
            pdfHref={pdfUrl(quoteId, data.draft.version)}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{data.blocked}.</p>
        ))}
      {data.items.length > 0 && (
        <ol aria-label="Emails" className="divide-y rounded-lg border">
          {data.items.map((email) => (
            <Row key={email.id} quoteId={quoteId} email={email} canRetry={canSend && data.draft?.version === email.version} />
          ))}
        </ol>
      )}
    </section>
  );
}

function Row({ quoteId, email, canRetry }: { quoteId: string; email: QuoteEmail; canRetry: boolean }) {
  const [label, style] = STATUS[email.status];
  return (
    <li className="grid gap-2 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium wrap-anywhere">{email.to.join(", ")}</p>
          {email.cc.length > 0 && <p className="text-xs wrap-anywhere text-muted-foreground">Cc {email.cc.join(", ")}</p>}
          <p className="text-xs text-muted-foreground">
            Version {email.version} · {email.by ?? "Someone"} · {formatDateTime(email.sentAt ?? email.createdAt)}
          </p>
        </div>
        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", style)}>{label}</span>
      </div>
      {email.error && <p className="text-destructive">{email.error.replace(/\.$/, "")}.</p>}
      <details>
        <summary className="cursor-pointer text-xs text-muted-foreground">Show message</summary>
        <p className="mt-2 font-medium wrap-anywhere">{email.subject}</p>
        <p className="mt-1 wrap-anywhere whitespace-pre-line">{email.message}</p>
        <p className="mt-2 text-xs text-muted-foreground">Attached: {email.fileName}</p>
      </details>
      {email.status === "failed" && canRetry && <RetryEmail quoteId={quoteId} emailId={email.id} />}
    </li>
  );
}
