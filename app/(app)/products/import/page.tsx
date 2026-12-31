import type { Metadata } from "next";
import { ImportForm } from "@/features/products/import-form";

export const metadata: Metadata = { title: "Import products" };

const EXAMPLE = `sku,name,unit,description,category,price,cost,currency,lead_time_days,active
BV-200-SS,Ball valve 2 inch SS316,pcs,Full bore,Valves,1950,1365,INR,7,true
PTFE-12,PTFE tape 12mm x 10m,rolls,,Sealing,,,,,`;

export default function ImportPage() {
  return (
    <div className="grid max-w-2xl gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Import products</h1>
      <ImportForm />
      <section className="text-sm">
        <h2 className="mb-2 text-base font-semibold">File format</h2>
        <ul className="mb-3 list-disc space-y-1 pl-5">
          <li>The first row names the columns. Only sku, name and unit are required.</li>
          <li>A SKU you already have is overwritten, also by blank cells. Products not in the file stay as they are.</li>
          <li>Costs change only if the file has a cost column. Sales reps and viewers never see them.</li>
          <li>If any line has a problem, nothing is imported.</li>
        </ul>
        <pre tabIndex={0} aria-label="Example file" className="overflow-x-auto rounded-lg border bg-muted/30 px-4 py-3 text-xs">
          {EXAMPLE}
        </pre>
      </section>
    </div>
  );
}
