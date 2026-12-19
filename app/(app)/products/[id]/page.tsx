import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { ProductForm } from "@/features/products/product-form";
import { attempt } from "@/lib/api/client";
import { getProduct } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Edit product" };

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit product</h1>
      <Suspense fallback={<Loading label="Loading product" />}>
        <EditProduct params={params} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params }: Pick<PageProps<"/products/[id]">, "params">) {
  const { data: product, error } = await attempt(getProduct((await params).id));
  if (error?.status === 404 || error?.code === "VALIDATION_ERROR") notFound();
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return <ProductForm product={product} />;
}
