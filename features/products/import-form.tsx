"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, fieldStyles } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/utils";
import { importProducts } from "./actions";

export function ImportForm() {
  const [state, action, pending] = useActionState(importProducts, {});
  return (
    <form action={action} className="grid gap-5">
      {state.error && (
        <Notice tone="error" title={state.error}>
          {state.problems && (
            <ul className="mt-1 list-disc pl-5">
              {state.problems.map((problem, i) => (
                <li key={i}>{problem}</li>
              ))}
            </ul>
          )}
        </Notice>
      )}
      <Field label="CSV file" htmlFor="file" hint="Up to 1,000 products.">
        <input
          id="file"
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          aria-describedby="file-hint"
          className={cn(fieldStyles, "py-2 file:mr-3 file:font-medium")}
        />
      </Field>
      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Importing…" : "Import products"}
        </Button>
      </div>
    </form>
  );
}
