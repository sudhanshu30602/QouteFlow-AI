import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { CustomerForm } from "@/features/customers/customer-form";
import { attempt } from "@/lib/api/client";
import { getRfq } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Add customer" };

export default function NewCustomerPage({ searchParams }: PageProps<"/customers/new">) {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Add customer</h1>
      <Suspense fallback={<Loading label="Loading" />}>
        <NewCustomer searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** With ?rfq=<id>, starts from the details written in that RFQ and links it on save. */
async function NewCustomer({ searchParams }: Pick<PageProps<"/customers/new">, "searchParams">) {
  const rfqId = (await searchParams).rfq;
  if (typeof rfqId !== "string") return <CustomerForm />;
  const { data: rfq, error } = await attempt(getRfq(rfqId));
  if (error?.status === 404 || error?.code === "VALIDATION_ERROR") notFound();
  if (error) return <Notice tone="error">{error.message}</Notice>;
  const { company, contactName, email, phone } = rfq.customer;
  return (
    <div className="grid gap-5">
      <Notice tone="info">
        Filled in from the RFQ. Check the name is the registered one; the RFQ is linked to this customer when you save.
      </Notice>
      <CustomerForm rfqId={rfq.id} initial={{ name: company ?? "", contactName, email, phone }} />
    </div>
  );
}
