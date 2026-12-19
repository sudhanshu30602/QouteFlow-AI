import type { Metadata } from "next";
import { ProductForm } from "@/features/products/product-form";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Add product</h1>
      <ProductForm />
    </div>
  );
}
