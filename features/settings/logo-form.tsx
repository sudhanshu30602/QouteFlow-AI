"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { saveLogo } from "./actions";

const MAX_BYTES = 2 * 1024 * 1024;

export function LogoForm({ logoId, canEdit }: { logoId: string | null; canEdit: boolean }) {
  const [state, action, pending] = useActionState(saveLogo, {});
  const [tooBig, setTooBig] = useState(false);

  return (
    <section aria-labelledby="logo-heading" className="grid max-w-2xl gap-4">
      <div className="grid gap-1">
        <h2 id="logo-heading" className="text-base font-semibold">Company logo</h2>
        <p className="text-sm text-muted-foreground">
          Printed at the top of your quote PDFs. Quotes already issued keep the logo they were issued with.
        </p>
      </div>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="info">{logoId ? "Logo saved." : "Logo removed."}</Notice>}
      {logoId ? (
        <div className="w-fit rounded-lg border bg-white p-4">
          {/* Private and already small, so there is nothing for next/image to optimize. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/settings/logo?v=${logoId}`} alt="Your company logo" className="max-h-20 max-w-60" />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No logo yet.</p>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-end gap-3">
          {/* A new key empties the file field after each save. */}
          <form key={logoId} action={action} className="flex flex-wrap items-end gap-3">
            <Field label={logoId ? "Replace the logo" : "Logo image"} htmlFor="logo" hint="PNG, JPEG or WebP up to 2 MB">
              <Input
                id="logo"
                name="logo"
                type="file"
                required
                accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm"
                aria-describedby="logo-hint"
                aria-invalid={tooBig || undefined}
                onChange={(e) => setTooBig((e.target.files?.[0]?.size ?? 0) > MAX_BYTES)}
              />
            </Field>
            <Button type="submit" disabled={pending || tooBig}>{pending ? "Saving…" : "Save logo"}</Button>
          </form>
          {logoId && (
            <form action={action}>
              <input type="hidden" name="remove" value="1" />
              <Button type="submit" variant="outline" disabled={pending}>Remove logo</Button>
            </form>
          )}
        </div>
      )}
      {tooBig && <Notice tone="error">This file is larger than 2 MB.</Notice>}
    </section>
  );
}
