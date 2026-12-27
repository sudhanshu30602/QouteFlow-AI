"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { PlanInput, RfqOutcome, RfqPriority } from "@/lib/api/types";
import { closeRfq, planRfq, reopenRfq } from "./actions";
import { OUTCOMES, PRIORITIES } from "./pipeline-info";

export interface OwnerOption {
  /** Empty: unassigned. */
  value: string;
  label: string;
}

/** Runs an action and keeps its error. On success the page re-renders with the saved values. */
function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (action: () => Promise<{ error: string } | undefined>) => {
    setError(undefined);
    start(async () => {
      const result = await action();
      start(() => setError(result?.error));
    });
  };
  return { pending, error, run };
}

export function PlanForm({ id, saved, owners, overdue }: {
  id: string;
  saved: Required<PlanInput>;
  owners: OwnerOption[];
  overdue: boolean;
}) {
  const { pending, error, run } = useAction();
  const [plan, setPlan] = useState(saved);
  // Only what changed is sent, so a teammate's change to another field isn't undone.
  const changes: PlanInput = {
    ...(plan.ownerId !== saved.ownerId && { ownerId: plan.ownerId }),
    ...(plan.priority !== saved.priority && { priority: plan.priority }),
    ...(plan.dueDate !== saved.dueDate && { dueDate: plan.dueDate }),
  };
  const dirty = Object.keys(changes).length > 0;
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => planRfq(id, changes));
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <Field label="Owner" htmlFor="plan-owner">
          <Select
            id="plan-owner"
            value={plan.ownerId ?? ""}
            disabled={pending || owners.length < 2}
            onChange={(e) => setPlan({ ...plan, ownerId: e.target.value || null })}
          >
            {owners.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="plan-priority">
          <Select
            id="plan-priority"
            value={plan.priority}
            disabled={pending}
            onChange={(e) => setPlan({ ...plan, priority: e.target.value as RfqPriority })}
          >
            {Object.entries(PRIORITIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Quote due" htmlFor="plan-due">
          <Input
            id="plan-due"
            type="date"
            value={plan.dueDate ?? ""}
            disabled={pending}
            onChange={(e) => setPlan({ ...plan, dueDate: e.target.value || null })}
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending || !dirty}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      {overdue && <p className="text-sm font-medium text-destructive">The quote is overdue.</p>}
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}

export function CloseRfq({ id }: { id: string }) {
  const { pending, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<RfqOutcome>("won");
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Close RFQ
        </Button>
      </div>
    );
  }
  return (
    <form
      aria-label="Close RFQ"
      className="grid gap-3 border-t pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => closeRfq(id, outcome, reason));
      }}
    >
      <Field label="How did it end?" htmlFor="close-outcome" hint={outcome === "won" ? "Needs an issued quote" : undefined}>
        <Select
          id="close-outcome"
          autoFocus
          className="sm:max-w-60"
          value={outcome}
          aria-describedby={outcome === "won" ? "close-outcome-hint" : undefined}
          onChange={(e) => setOutcome(e.target.value as RfqOutcome)}
        >
          {Object.entries(OUTCOMES).map(([value, label]) => (
            <option key={value} value={value}>
              {value === "closed" ? "Closed for another reason" : label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={outcome === "won" ? "Reason (optional)" : "Reason"} htmlFor="close-reason">
        <Textarea
          id="close-reason"
          rows={2}
          maxLength={2000}
          required={outcome !== "won"}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        While it is closed, the details, products and quote can&apos;t be changed. You can reopen it later.
      </p>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || (outcome !== "won" && !reason.trim())}>
          {pending ? "Closing…" : outcome === "closed" ? "Close RFQ" : `Close as ${OUTCOMES[outcome].toLowerCase()}`}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={() => setOpen(false)}>
          Keep open
        </Button>
      </div>
    </form>
  );
}

export function ReopenRfq({ id }: { id: string }) {
  const { pending, error, run } = useAction();
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={pending} onClick={() => run(() => reopenRfq(id))}>
          {pending ? "Reopening…" : "Reopen RFQ"}
        </Button>
        <p className="text-xs text-muted-foreground">
          The details, products and quote are locked while it is closed. Reopening removes the outcome and reason.
        </p>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
