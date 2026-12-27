"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { ApprovalStep, QuoteDetail } from "@/lib/api/types";
import { formatDateTime } from "@/features/rfqs/format";
import { decideApproval, issueQuote, reopenQuote, type ActionError } from "./actions";
import { formatMoney } from "./format";

const STEP: Record<ApprovalStep["action"], string> = {
  submitted: "Asked for approval",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Asked for changes",
  reopened: "Reopened for edits",
};

/** Plain values only, so server pages can render it too. */
export function ApprovalHistory({ steps, currency, digits }: { steps: ApprovalStep[]; currency: string; digits: number }) {
  if (!steps.length) return null;
  const money = (n: number) => formatMoney(n, currency, digits);
  return (
    <ol className="grid gap-2 text-sm">
      {steps.map((s, i) => (
        <li key={i} className="border-l-2 pl-3">
          <span className="font-medium">{STEP[s.action]}</span>
          <span className="text-muted-foreground">
            {" "}· {s.by ?? "Someone"} · {formatDateTime(s.at)} · total {money(s.grandTotal)}
          </span>
          {s.comment && <p className="mt-0.5 whitespace-pre-line">“{s.comment}”</p>}
        </li>
      ))}
    </ol>
  );
}

/**
 * Approval state of a locked version and what this person can do next. Who may do what is
 * decided by the backend; these flags only hide buttons that would be refused.
 */
export function ApprovalPanel({ quote, canEdit, canApprove, myUserId, isOwner }: {
  quote: QuoteDetail;
  canEdit: boolean;
  canApprove: boolean;
  myUserId: string;
  isOwner: boolean;
}) {
  const v = quote.current;
  const [comment, setComment] = useState("");
  const [result, setResult] = useState<ActionError>();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionError | undefined>) => start(async () => setResult(await fn()));

  const submittedBy = [...v.approval.history].reverse().find((s) => s.action === "submitted")?.byUserId;
  const ownSubmission = submittedBy === myUserId && !isOwner;
  const decide = (decision: "approve" | "reject" | "request_changes") =>
    run(() => decideApproval(quote.id, { decision, comment: comment.trim() || null, updatedAt: v.updatedAt }));

  return (
    <section className="grid gap-4 rounded-lg border p-5">
      <h2 className="text-base font-semibold">Approval</h2>
      {v.approval.reasons.length > 0 && (
        <div className="text-sm">
          <p className="text-muted-foreground">Needed because:</p>
          <ul className="mt-1 list-disc pl-5">
            {v.approval.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      <ApprovalHistory steps={v.approval.history} currency={v.currency} digits={v.pricingRules.minorDigits} />
      {result && (
        <Notice tone="error" title={result.problems && result.problems.length > 1 ? result.error : undefined}>
          {result.problems && result.problems.length > 1 ? (
            <ul className="mt-1 list-disc pl-5">
              {result.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : (
            result.error
          )}
        </Notice>
      )}

      {v.status === "pending_approval" && canApprove && !ownSubmission && (
        <div className="grid gap-3">
          <Field label="Comment" htmlFor="approval-comment" hint="Needed to reject or ask for changes">
            <Textarea id="approval-comment" rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} aria-describedby="approval-comment-hint" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => decide("approve")}>
              Approve version {v.version}
            </Button>
            <Button variant="outline" disabled={pending || !comment.trim()} onClick={() => decide("request_changes")}>
              Ask for changes
            </Button>
            <Button variant="outline" disabled={pending || !comment.trim()} onClick={() => decide("reject")}>
              Reject
            </Button>
          </div>
        </div>
      )}
      {v.status === "pending_approval" && canApprove && ownSubmission && (
        <p className="text-sm text-muted-foreground">You asked for this approval, so someone else has to decide.</p>
      )}
      {v.status === "pending_approval" && !canApprove && (
        <p className="text-sm text-muted-foreground">Waiting for an approver. The quote can&apos;t be changed meanwhile.</p>
      )}

      {canEdit && (v.status === "pending_approval" || v.status === "approved") && (
        <div className="flex flex-wrap items-center gap-2">
          {v.status === "approved" && (
            <Button disabled={pending} onClick={() => run(() => issueQuote(quote.id, v.updatedAt))}>
              Issue quote
            </Button>
          )}
          <Button variant="outline" disabled={pending} onClick={() => run(() => reopenQuote(quote.id, v.updatedAt))}>
            {v.status === "approved" ? "Reopen for edits" : "Withdraw request"}
          </Button>
          <p className="basis-full text-xs text-muted-foreground">
            {v.status === "approved"
              ? "Reopening drops the approval: after editing, it has to be approved again."
              : "Withdrawing returns the quote to draft so you can change it."}
          </p>
        </div>
      )}
    </section>
  );
}
