import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  error: "border-destructive/30 bg-destructive/5 text-destructive",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  info: "border-border bg-muted text-foreground",
};

/** Inline message. Errors are announced to screen readers. */
export function Notice({ tone, title, children, className }: {
  tone: keyof typeof tones;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-lg border px-4 py-3 text-sm", tones[tone], className)}
    >
      {title && <p className="font-medium">{title}</p>}
      {children}
    </div>
  );
}
