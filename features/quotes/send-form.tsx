"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { QuoteEmail, QuoteEmails } from "@/lib/api/types";
import { retryEmail, sendQuote } from "./actions";

/** "a@x.com, b@x.com" → list. Commas, semicolons, spaces and new lines all separate; the backend checks each address. */
const addresses = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

const RESULT: Record<QuoteEmail["status"], string> = {
  sent: "Email sent.",
  demo: "Demo only: the email was recorded, but nothing was sent.",
  failed: "The email wasn't sent. You can try again below.",
  sending: "The email is still being sent. Reload this page in a moment.",
};

/** Write the email, then confirm recipients and file on a second step before anything is sent. */
export function SendForm({ quoteId, draft, demo, from, replyTo, pdfHref }: {
  quoteId: string;
  draft: NonNullable<QuoteEmails["draft"]>;
  demo: boolean;
  from: string | null;
  replyTo: string | null;
  pdfHref: string;
}) {
  const [step, setStep] = useState<"closed" | "write" | "confirm">("closed");
  const suggested = { to: draft.to.join(", "), cc: "", subject: draft.subject, message: draft.message };
  const [email, setEmail] = useState(suggested);
  // One id per email, kept until the backend answers with a result: a double click or a second try after a lost
  // connection repeats the same request. A ref, because two quick clicks can come before a re-render.
  const requestId = useRef<string>(undefined);
  const [result, setResult] = useState<QuoteEmail["status"]>();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const to = addresses(email.to);
  const cc = addresses(email.cc);
  const set = (name: keyof typeof email) => (e: { target: { value: string } }) => setEmail({ ...email, [name]: e.target.value });

  const send = () => {
    const id = (requestId.current ??= crypto.randomUUID());
    setError(undefined);
    start(async () => {
      let answer: Awaited<ReturnType<typeof sendQuote>>;
      try {
        answer = await sendQuote(quoteId, { requestId: id, version: draft.version, to, cc, subject: email.subject, message: email.message });
      } catch {
        answer = { error: "The connection was lost. Press send again: it won't be sent twice" };
      }
      start(() => {
        if ("error" in answer) return setError(answer.error);
        setResult(answer.status);
        requestId.current = undefined;
        // The next email starts fresh, so nobody is copied by accident.
        setEmail(suggested);
        setStep("closed");
      });
    });
  };

  if (step === "closed") {
    return (
      <div className="grid justify-items-start gap-3">
        {result && (
          <Notice tone={result === "failed" ? "error" : result === "demo" ? "warning" : "info"} className="w-full">
            {RESULT[result]}
          </Notice>
        )}
        <Button
          size="lg"
          onClick={() => {
            setResult(undefined);
            setStep("write");
          }}
        >
          {demo ? "Write email (demo)" : "Write email"}
        </Button>
      </div>
    );
  }

  const demoNotice = demo && (
    <Notice tone="warning" title="Demo mode: nothing will be sent">
      No email service is connected, so the customer won&apos;t get this email. It is only recorded here.
    </Notice>
  );

  if (step === "confirm") {
    return (
      <div role="group" aria-label="Confirm the email" className="grid gap-4">
        {demoNotice}
        <dl className="grid gap-3 text-sm">
          <Row label="To">{to.join(", ")}</Row>
          {cc.length > 0 && <Row label="Cc">{cc.join(", ")}</Row>}
          {from && <Row label="From">{from}</Row>}
          <Row label="Replies go to">{replyTo ?? (from ? "The sender address above" : "Not set: add an email in Settings")}</Row>
          <Row label="Subject">{email.subject}</Row>
          <Row label="Attachment">
            <a href={pdfHref} target="_blank" rel="noopener" className="font-medium underline">
              {draft.fileName}
            </a>{" "}
            (version {draft.version})
          </Row>
          <Row label="Message">
            <span className="whitespace-pre-line">{email.message}</span>
          </Row>
        </dl>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button size="lg" disabled={pending} onClick={send}>
            {pending ? (demo ? "Recording…" : "Sending…") : demo ? "Record demo email" : `Send to ${to.length + cc.length} ${to.length + cc.length === 1 ? "person" : "people"}`}
          </Button>
          {/* Focused instead of Send, so pressing Enter twice in the form can't send the email. */}
          <Button size="lg" variant="ghost" autoFocus disabled={pending} onClick={() => setStep("write")}>
            Back to edit
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      aria-label="Write the email"
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        setStep("confirm");
      }}
    >
      {demoNotice}
      <Field label="To" htmlFor="email-to" hint="Separate several addresses with commas">
        <Input id="email-to" autoFocus required value={email.to} onChange={set("to")} aria-describedby="email-to-hint" />
      </Field>
      <Field label="Cc (optional)" htmlFor="email-cc">
        <Input id="email-cc" value={email.cc} onChange={set("cc")} />
      </Field>
      <Field label="Subject" htmlFor="email-subject">
        <Input id="email-subject" required maxLength={200} value={email.subject} onChange={set("subject")} />
      </Field>
      <Field label="Message" htmlFor="email-message" hint={`${draft.fileName} is attached`}>
        <Textarea id="email-message" required rows={10} maxLength={10_000} value={email.message} onChange={set("message")} aria-describedby="email-message-hint" />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" disabled={!to.length || !email.subject.trim() || !email.message.trim()}>
          Check before sending
        </Button>
        <Button size="lg" variant="ghost" onClick={() => setStep("closed")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 wrap-anywhere">{children}</dd>
    </div>
  );
}

export function RetryEmail({ quoteId, emailId }: { quoteId: string; emailId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => {
          setError(undefined);
          start(async () => {
            const result = await retryEmail(quoteId, emailId);
            start(() => setError(result?.error));
          });
        }}
      >
        {pending ? "Trying again…" : "Try again"}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
