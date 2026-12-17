import type { ReactNode } from "react";

export function EditedTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-md bg-violet-100 px-1.5 py-0.5 text-xs font-medium text-violet-900">
      {children}
    </span>
  );
}

/** Shown next to a value a person changed, so the AI's reading is never lost. */
export function AiRead({ value, children }: { value: string | null; children?: ReactNode }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs in-[.text-right]:justify-end font-normal text-muted-foreground">
      <EditedTag>Edited</EditedTag>
      <span className="min-w-0 wrap-break-word">AI read: {value?.trim() || "not stated"}</span>
      {children}
    </span>
  );
}
