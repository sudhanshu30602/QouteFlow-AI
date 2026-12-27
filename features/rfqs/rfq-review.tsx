"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { RfqDetail } from "@/lib/api/types";
import { ReviewForm } from "./review-form";

/** Shows the review form, or `children` (the read-only values) once the RFQ is confirmed or closed. */
export function RfqReview({ rfq, children }: { rfq: RfqDetail; children: ReactNode }) {
  const [reopened, setReopened] = useState(false);
  const [saved, setSaved] = useState<string>();
  const closed = rfq.outcome !== null;
  const editing = !closed && (rfq.status === "extracted" || reopened);
  const doc = rfq.source.document;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid min-w-0 grid-cols-1 content-start gap-6">
        {saved && !closed && <Notice tone="info">{saved}</Notice>}
        {editing ? (
          <ReviewForm
            // A new version from the server replaces whatever the form holds.
            key={rfq.updatedAt}
            rfq={rfq}
            onChange={() => setSaved(undefined)}
            onSaved={(confirmed) => {
              setReopened(false);
              setSaved(confirmed ? "Details confirmed." : "Draft saved.");
            }}
            onCancel={reopened ? () => setReopened(false) : undefined}
          />
        ) : (
          <>
            {children}
            {!closed && (
              <div>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setSaved(undefined);
                    setReopened(true);
                  }}
                >
                  Edit details
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <aside className="order-first min-w-0 lg:order-none lg:sticky lg:top-6 lg:self-start">
        <h2 className="mb-1 text-base font-semibold">{doc ? "Text read from the document" : "Original text"}</h2>
        {doc ? (
          <p className="mb-3 text-xs text-muted-foreground">
            Written out by AI from{" "}
            <a href={`/rfqs/${rfq.id}/document`} target="_blank" rel="noopener" className="font-medium underline">
              {doc.fileName}
            </a>
            . Check it against the file.
          </p>
        ) : (
          <div className="mb-2" />
        )}
        <pre
          tabIndex={0}
          aria-label={doc ? "Text read from the document" : "Original text"}
          className="max-h-56 overflow-y-auto rounded-lg border bg-muted/30 px-4 py-3 font-sans text-sm leading-relaxed wrap-break-word whitespace-pre-wrap lg:max-h-[calc(100dvh-8rem)]"
        >
          {rfq.sourceText}
        </pre>
      </aside>
    </div>
  );
}
