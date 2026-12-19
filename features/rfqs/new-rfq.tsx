"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { RfqForm } from "./rfq-form";
import { UploadForm } from "./upload-form";

const modes = { text: "Paste text", file: "Upload PDF or photo" } as const;

export function NewRfq() {
  const [mode, setMode] = useState<keyof typeof modes>("text");
  return (
    <div className="grid gap-6">
      <div role="group" aria-label="How to add the RFQ" className="inline-flex w-fit rounded-lg border p-0.5">
        {(Object.keys(modes) as (keyof typeof modes)[]).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              mode === m ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {modes[m]}
          </button>
        ))}
      </div>
      {mode === "text" ? <RfqForm /> : <UploadForm />}
    </div>
  );
}
