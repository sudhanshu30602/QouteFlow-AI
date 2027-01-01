"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { RfqDetail } from "@/lib/api/types";
import { EvidenceProvider, SourceText } from "./evidence";
import { ReviewForm } from "./review-form";

/** Shows the review form, or `children` (the read-only values) once the RFQ is confirmed or closed. */
export function RfqReview({ rfq, children }: { rfq: RfqDetail; children: ReactNode }) {
  const [reopened, setReopened] = useState(false);
  const [saved, setSaved] = useState<string>();
  const closed = rfq.outcome !== null;
  const editing = !closed && (rfq.status === "extracted" || reopened);
  const doc = rfq.source.document;
  const isSheet = doc !== null && /spreadsheet|excel/.test(doc.mimeType);

  return (
    <EvidenceProvider>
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
              {isSheet ? "Read from the cells of" : "Written out by AI from"}{" "}
              <a href={`/rfqs/${rfq.id}/document`} target="_blank" rel="noopener" className="font-medium underline">
                {doc.fileName}
              </a>
              . {isSheet ? "Dates are written out in full; pictures and cell comments aren't included." : "Check it against the file."}
            </p>
          ) : (
            <div className="mb-2" />
          )}
          <SourceText text={rfq.sourceText} label={doc ? "Text read from the document" : "Original text"} />
        </aside>
      </div>
    </EvidenceProvider>
  );
}
