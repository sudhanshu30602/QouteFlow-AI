import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { RfqDetails } from "@/features/rfqs/rfq-details";
import { attempt } from "@/lib/api/client";
import { getRfq } from "@/lib/api/queries";

export const metadata: Metadata = { title: "RFQ" };

export default function RfqPage({ params }: PageProps<"/rfqs/[id]">) {
  return (
    <>
      <Link href="/rfqs" className="mb-6 inline-block text-sm text-muted-foreground hover:text-foreground">
        ← All RFQs
      </Link>
      <Suspense fallback={<Loading label="Loading RFQ" />}>
        <Rfq params={params} />
      </Suspense>
    </>
  );
}

async function Rfq({ params }: Pick<PageProps<"/rfqs/[id]">, "params">) {
  const { data: rfq, error } = await attempt(getRfq((await params).id));
  if (error?.status === 404 || error?.code === "VALIDATION_ERROR") notFound();
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return <RfqDetails rfq={rfq} />;
}
