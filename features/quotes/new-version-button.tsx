"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { newVersion } from "./actions";

export function NewVersionButton({ quoteId }: { quoteId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="grid justify-items-start gap-2">
      {error && <Notice tone="error">{error}</Notice>}
      <Button size="lg" variant="outline" disabled={pending} onClick={() => start(async () => setError((await newVersion(quoteId))?.error))}>
        {pending ? "Creating…" : "Make changes in a new version"}
      </Button>
    </div>
  );
}
