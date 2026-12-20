"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { PendingInvitation } from "@/lib/api/types";
import { acceptInvitation } from "./actions";
import { ROLE_INFO } from "./roles";

export function Invitations({ invitations }: { invitations: PendingInvitation[] }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <section className="mb-8 grid gap-3">
      <h2 className="text-base font-semibold">You&apos;re invited</h2>
      {error && <Notice tone="error">{error}</Notice>}
      <ul className="grid gap-2">
        {invitations.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm">
            <span>
              <span className="font-medium">{i.organization.name}</span>
              <span className="text-muted-foreground"> · as {ROLE_INFO[i.role].label}</span>
            </span>
            <Button disabled={pending} onClick={() => start(async () => setError((await acceptInvitation(i.id))?.error))}>
              Join
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Or create a new workspace of your own:</p>
    </section>
  );
}
