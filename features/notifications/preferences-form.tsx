"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/features/rfqs/use-action";
import type { NotificationKind } from "@/lib/api/types";
import { savePreferences } from "./actions";
import { KINDS } from "./describe";

const ALL = Object.keys(KINDS) as NotificationKind[];

export function PreferencesForm({ muted: saved }: { muted: NotificationKind[] }) {
  const { pending, error, run } = useAction();
  const [muted, setMuted] = useState(saved);
  const [done, setDone] = useState(false);
  const toggle = (kind: NotificationKind, on: boolean) => {
    setDone(false);
    setMuted((m) => (on ? m.filter((k) => k !== kind) : [...m, kind]));
  };
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(false);
        run(() => savePreferences(muted), () => setDone(true));
      }}
    >
      <fieldset disabled={pending} className="divide-y rounded-lg border">
        <legend className="sr-only">Tell me about</legend>
        {ALL.map((kind) => (
          <label key={kind} className="flex cursor-pointer items-start gap-3 px-4 py-3 text-sm">
            <input
              type="checkbox"
              id={`notify-${kind}`}
              className="mt-1"
              checked={!muted.includes(kind)}
              onChange={(e) => toggle(kind, e.target.checked)}
            />
            <span>
              <span className="font-medium">{KINDS[kind].label}</span>
              <span className="block text-muted-foreground">{KINDS[kind].hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {error && <Notice tone="error">{error}</Notice>}
      {done && <Notice tone="info">Saved. This applies to new notifications.</Notice>}
      <Button type="submit" size="lg" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
