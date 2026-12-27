import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { CustomerForm } from "@/features/customers/customer-form";
import { attempt } from "@/lib/api/client";
import { getCustomer } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Edit customer" };

export default function EditCustomerPage({ params }: PageProps<"/customers/[id]/edit">) {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit customer</h1>
      <Suspense fallback={<Loading label="Loading customer" />}>
        <EditCustomer params={params} />
      </Suspense>
    </div>
  );
}

async function EditCustomer({ params }: Pick<PageProps<"/customers/[id]/edit">, "params">) {
  const { data: customer, error } = await attempt(getCustomer((await params).id));
  if (error?.status === 404 || error?.code === "VALIDATION_ERROR") notFound();
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted-foreground">Quotes already created keep the details they were made with.</p>
      <CustomerForm customer={customer} />
    </div>
  );
}
