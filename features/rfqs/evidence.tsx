"use client";

import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import type { Span } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const same = (a: Span | null, b: Span | null) => a !== null && b !== null && a.start === b.start && a.end === b.end;

const Evidence = createContext<{ active: Span | null; show: (span: Span | null) => void }>({ active: null, show: () => {} });

/** Connects the values with the source text next to them. */
export function EvidenceProvider({ children }: { children: ReactNode }) {
  const [active, show] = useState<Span | null>(null);
  return <Evidence value={{ active, show }}>{children}</Evidence>;
}

/** Marks where a value is written. Shows nothing if the AI read no value there. */
export function SourceButton({ label, span, quiet }: {
  label: string;
  /** null: the AI gave a value, but it isn't in the text. */
  span: Span | null | undefined;
  /** For values that are often filled in by convention, like "pcs": missing is no warning sign. */
  quiet?: boolean;
}) {
  const { active, show } = use(Evidence);
  if (span === undefined) return null;
  if (span === null) {
    return <span className={cn("text-xs font-normal", quiet ? "text-muted-foreground" : "text-amber-800")}>Not found in the text</span>;
  }
  const on = same(active, span);
  return (
    <button
      type="button"
      aria-label={`Show ${label} in the text`}
      aria-pressed={on}
      onClick={() => show(on ? null : { ...span })}
      className={cn(
        "rounded-sm px-1 text-xs font-normal text-muted-foreground underline underline-offset-2 hover:text-foreground",
        on && "bg-yellow-200 text-foreground",
      )}
    >
      Source
    </button>
  );
}

export function SourceText({ text, label }: { text: string; label: string }) {
  const { active } = use(Evidence);
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    // On a phone the text is above the values, so this moves the page as well.
    if (active) mark.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <>
      <pre
        tabIndex={0}
        aria-label={label}
        className="max-h-56 overflow-y-auto rounded-lg border bg-muted/30 px-4 py-3 font-sans text-sm leading-relaxed wrap-break-word whitespace-pre-wrap lg:max-h-[calc(100dvh-8rem)]"
      >
        {active ? (
          <>
            {text.slice(0, active.start)}
            <mark ref={mark} className="scroll-my-10 rounded-sm bg-yellow-200 text-foreground">
              {text.slice(active.start, active.end)}
            </mark>
            {text.slice(active.end)}
          </>
        ) : (
          text
        )}
      </pre>
      <p role="status" className="sr-only">
        {active && `In the text: ${text.slice(active.start, active.end)}`}
      </p>
    </>
  );
}
