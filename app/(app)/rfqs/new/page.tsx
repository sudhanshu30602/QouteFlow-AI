import type { Metadata } from "next";
import { RfqForm } from "@/features/rfqs/rfq-form";

export const metadata: Metadata = { title: "New RFQ" };

export default function NewRfqPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">New RFQ</h1>
      <RfqForm />
    </div>
  );
}
