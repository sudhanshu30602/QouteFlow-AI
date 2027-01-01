"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { uploadRfq } from "./actions";

const MAX_BYTES = 5 * 1024 * 1024;
const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function UploadForm() {
  const [state, action, pending] = useActionState(uploadRfq, {});
  const [file, setFile] = useState<File | null>(null);
  const tooBig = !!file && file.size > MAX_BYTES;

  return (
    <form action={action} className="grid gap-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="PDF, Excel file or photo" htmlFor="file" hint="PDF, Excel (.xlsx, .xls), PNG, JPEG or WebP up to 5 MB. A phone photo of a printed RFQ works too.">
        <Input
          id="file"
          name="file"
          type="file"
          required
          accept=".pdf,.xlsx,.xls,.xlsm,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
          className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm"
          aria-describedby="file-hint"
          aria-invalid={tooBig || undefined}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </Field>
      {file && !tooBig && <p className="text-sm text-muted-foreground">{file.name} · {formatSize(file.size)}</p>}
      {tooBig && <Notice tone="error">This file is {formatSize(file.size)}. The limit is 5 MB.</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={pending || tooBig}>
          {pending ? "Reading…" : "Read document"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {pending && "Reading the document, then extracting the details. This takes about 5–10 seconds, up to a minute for lists with hundreds of items."}
        </p>
      </div>
      <p className="text-xs text-muted-foreground">
        The file is first turned into text (by AI for PDFs and photos, cell by cell for Excel), then the AI extracts the details from that text. You can check both on the next screen.
      </p>
    </form>
  );
}
