"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { createQuote, type ActionError } from "./actions";

export function CreateQuoteButton({ rfqId }: { rfqId: string }) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<ActionError>();
  return (
    <div className="grid justify-items-start gap-3">
      {failed && (
        <Notice tone={failed.code === "MATCHES_UNDECIDED" || failed.code === "SETTINGS_MISSING" ? "warning" : "error"}>
          {failed.error}
          {failed.code === "SETTINGS_MISSING" && (
            <>
              {" "}
              <Link href="/settings" className="font-medium underline">
                Open settings
              </Link>
            </>
          )}
        </Notice>
      )}
      <Button size="lg" disabled={pending} onClick={() => start(async () => setFailed(await createQuote(rfqId)))}>
        {pending ? "Creating…" : "Create quote"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Uses the products chosen above. Catalogue prices are filled in when their currency and unit match; you check the rest.
      </p>
    </div>
  );
}
