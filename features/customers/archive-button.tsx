"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { setArchived } from "./actions";

export function ArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="grid gap-2">
      <Button
        variant="outline"
        size="lg"
        disabled={pending}
        onClick={() => {
          setError(undefined);
          startTransition(async () => {
            const result = await setArchived(id, !archived);
            startTransition(() => setError(result?.error));
          });
        }}
      >
        {pending ? "Saving…" : archived ? "Restore" : "Archive"}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
