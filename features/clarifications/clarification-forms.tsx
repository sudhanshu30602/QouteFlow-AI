"use client";

import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/features/rfqs/use-action";
import type { ClarificationDraft } from "@/lib/api/types";
import { draftQuestions, recordAnswer, recordSent } from "./actions";

const toggled = (list: string[], value: string, on: boolean) => (on ? [...list, value] : list.filter((v) => v !== value));

function Checks({ legend, options, value, onChange, disabled }: {
  legend: string;
  options: { text: string; note?: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="grid gap-2 text-sm">
      <legend className="mb-2 font-medium">{legend}</legend>
      {options.map(({ text, note }) => (
        <label key={text} className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-1" checked={value.includes(text)} onChange={(e) => onChange(toggled(value, text, e.target.checked))} />
          <span className="min-w-0 wrap-anywhere">
            {text}
            {note && <span className="text-muted-foreground"> ({note})</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Pick questions, get a draft, edit it, send it yourself, then record it. */
export function AskForm({ rfqId, open, email }: { rfqId: string; open: { text: string; asked: boolean }[]; email: string | null }) {
  const [chosen, setChosen] = useState(() => open.filter((q) => !q.asked).map((q) => q.text));
  const [draft, setDraft] = useState<ClarificationDraft>();
  const [copied, setCopied] = useState<"yes" | "failed">();
  const [draftError, setDraftError] = useState<string>();
  const [drafting, start] = useTransition();
  const { pending, error, run } = useAction();

  const write = () => {
    setDraftError(undefined);
    start(async () => {
      let result: Awaited<ReturnType<typeof draftQuestions>>;
      try {
        // Same order as on the RFQ, whatever order they were ticked in.
        result = await draftQuestions(rfqId, open.map((q) => q.text).filter((q) => chosen.includes(q)));
      } catch {
        result = { error: "The connection was lost. Try again" };
      }
      start(() => ("error" in result ? setDraftError(result.error) : setDraft(result.draft)));
    });
  };

  if (!draft) {
    return (
      <div className="grid justify-items-start gap-4 rounded-lg border p-4">
        <Checks
          legend="Still to ask"
          options={open.map((q) => ({ text: q.text, note: q.asked ? "asked, no answer yet" : undefined }))}
          value={chosen}
          onChange={setChosen}
          disabled={drafting}
        />
        {draftError && <Notice tone="error" className="w-full">{draftError}</Notice>}
        <Button size="lg" disabled={drafting || !chosen.length} onClick={write}>
          {drafting ? "Writing…" : "Write a message with AI"}
        </Button>
      </div>
    );
  }

  const edit = (change: Partial<ClarificationDraft>) => {
    setCopied(undefined);
    setDraft({ ...draft, ...change });
  };
  const mail = `mailto:${encodeURIComponent(email ?? "")}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.message.replace(/\r?\n/g, "\r\n"))}`;
  return (
    <form
      aria-label="Message to the customer"
      className="grid gap-4 rounded-lg border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => recordSent(rfqId, { questions: chosen, subject: draft.subject, message: draft.message }), () => setDraft(undefined));
      }}
    >
      <Notice tone={draft.wording === "ai" ? "info" : "warning"} title="Draft: nothing has been sent">
        {draft.wording === "ai"
          ? "AI worded the questions. Check them, then send the message from your own email."
          : `AI couldn't word ${draft.wording === "mixed" ? "some of the" : "the"} questions, so they are as noted on the RFQ. Edit them, then send the message from your own email.`}
      </Notice>
      <Field label="Subject" htmlFor="clarify-subject">
        <Input id="clarify-subject" required maxLength={200} disabled={pending} value={draft.subject} onChange={(e) => edit({ subject: e.target.value })} />
      </Field>
      <Field label="Message" htmlFor="clarify-message">
        <Textarea id="clarify-message" autoFocus required rows={12} maxLength={10_000} disabled={pending} value={draft.message} onChange={(e) => edit({ message: e.target.value })} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <a href={mail} className={buttonVariants({ variant: "outline", size: "lg" })}>
          Open in your email app
        </a>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => navigator.clipboard.writeText(draft.message).then(() => setCopied("yes"), () => setCopied("failed"))}
        >
          Copy message
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {copied === "yes" ? "Copied." : copied === "failed" ? "Couldn't copy. Select the text instead." : ""}
        </span>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" disabled={pending || !draft.subject.trim() || !draft.message.trim()}>
          {pending ? "Saving…" : "I sent it: record it"}
        </Button>
        <Button type="button" size="lg" variant="ghost" disabled={pending} onClick={() => setDraft(undefined)}>
          Discard draft
        </Button>
      </div>
    </form>
  );
}

export function AnswerForm({ rfqId, id, questions }: { rfqId: string; id: string; questions: string[] }) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const [resolved, setResolved] = useState<string[]>([]);
  const { pending, error, run } = useAction();
  if (!open) {
    return (
      <div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Record the answer
        </Button>
      </div>
    );
  }
  return (
    <form
      aria-label="Customer's answer"
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => recordAnswer(rfqId, id, { answer, resolved }));
      }}
    >
      <Field label="What the customer answered" htmlFor={`answer-${id}`}>
        <Textarea id={`answer-${id}`} autoFocus required rows={4} maxLength={10_000} disabled={pending} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </Field>
      <Checks legend="Which questions does this settle?" options={questions.map((text) => ({ text }))} value={resolved} onChange={setResolved} disabled={pending} />
      <p className="text-xs text-muted-foreground">
        Settled questions leave the open list. If the answer changes a quantity, date or other detail, correct it on the RFQ too.
        Save any changes you are making to the details above first: settling a question reloads them.
      </p>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || !answer.trim()}>
          {pending ? "Saving…" : "Save answer"}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
