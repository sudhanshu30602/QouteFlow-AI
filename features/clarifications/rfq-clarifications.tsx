import { Notice } from "@/components/ui/notice";
import { formatDateTime } from "@/features/rfqs/format";
import { attempt } from "@/lib/api/client";
import { can, getClarifications } from "@/lib/api/queries";
import type { RfqDetail } from "@/lib/api/types";
import { AnswerForm, AskForm } from "./clarification-forms";

/** What is still unclear, the messages that asked about it, and what the customer answered. */
export async function RfqClarifications({ rfq }: { rfq: RfqDetail }) {
  const [{ data, error }, mayEdit] = await Promise.all([attempt(getClarifications(rfq.id)), can("editRfqs")]);
  if (error) return <Notice tone="error">{error.message}</Notice>;
  const editable = mayEdit && !rfq.outcome;
  const waiting = new Set(data.items.filter((c) => !c.answer).flatMap((c) => c.questions));
  const open = rfq.missingInfo.map((text) => ({ text, asked: waiting.has(text) }));
  return (
    <div className="grid gap-4">
      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">No open questions.</p>
      ) : editable ? (
        // A changed list starts the form again, so it can't hold questions that are gone.
        <AskForm key={JSON.stringify(open)} rfqId={rfq.id} open={open} email={rfq.customer.email} />
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {open.map((q) => (
            <li key={q.text}>{q.text}</li>
          ))}
        </ul>
      )}
      {data.items.length > 0 && (
        <ol aria-label="Questions sent" className="divide-y rounded-lg border">
          {data.items.map((c) => (
            <li key={c.id} className="grid gap-2 px-4 py-3 text-sm">
              <p className="text-xs wrap-anywhere text-muted-foreground">
                <span className="font-medium text-foreground">{c.answer ? "Answered" : "Waiting for an answer"}</span> · Asked by{" "}
                {c.sentBy ?? "someone"} · {formatDateTime(c.sentAt)}
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {c.questions.map((q) => (
                  <li key={q} className="wrap-anywhere">
                    {q}
                    {c.answer?.resolved.includes(q) && <span className="text-muted-foreground"> (settled)</span>}
                  </li>
                ))}
              </ul>
              <details>
                <summary className="cursor-pointer text-muted-foreground">Message sent</summary>
                <p className="mt-2 font-medium wrap-anywhere">{c.subject}</p>
                <p className="mt-1 wrap-anywhere whitespace-pre-line">{c.message}</p>
              </details>
              {c.answer ? (
                <div className="rounded-lg bg-muted/50 px-3 py-2">
                  <p className="wrap-anywhere whitespace-pre-line">{c.answer.text}</p>
                  <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">
                    Recorded by {c.answer.by ?? "someone"} · {formatDateTime(c.answer.at)}
                  </p>
                </div>
              ) : (
                editable && <AnswerForm rfqId={rfq.id} id={c.id} questions={c.questions} />
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
