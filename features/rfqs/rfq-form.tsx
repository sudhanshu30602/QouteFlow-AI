"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { extractRfq } from "./actions";

/** Same limit as the backend. */
const MAX_LENGTH = 50_000;

export function RfqForm({ initialText = "" }: { initialText?: string }) {
  const [state, action, pending] = useActionState(extractRfq, {});
  // Controlled, because React clears uncontrolled fields after an action and the text must survive an error.
  const [text, setText] = useState(initialText);
  const tooLong = text.length > MAX_LENGTH;

  return (
    <form action={action} className="grid gap-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="RFQ text" htmlFor="text" hint="Paste the whole email or message, including the signature.">
        <Textarea
          id="text"
          name="text"
          rows={16}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          readOnly={pending}
          aria-describedby="text-hint"
          aria-invalid={tooLong || undefined}
        />
      </Field>
      {tooLong && (
        <Notice tone="error">
          This text has {text.length.toLocaleString("en")} characters. The limit is {MAX_LENGTH.toLocaleString("en")}.
        </Notice>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {/* Not disabled while empty: the server-rendered button would stay dead if JavaScript is slow or blocked. */}
        <Button type="submit" size="lg" disabled={pending || tooLong}>
          {pending ? "Extracting…" : "Extract details"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {pending && "Reading the RFQ. This usually takes a few seconds."}
        </p>
      </div>
    </form>
  );
}
