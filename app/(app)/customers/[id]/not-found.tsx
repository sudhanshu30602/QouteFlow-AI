import Link from "next/link";

export default function CustomerNotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-lg font-semibold">Customer not found</h1>
      <p className="mt-1 text-sm text-muted-foreground">It doesn&apos;t exist in this workspace.</p>
      <Link href="/customers" className="mt-4 inline-block text-sm font-medium underline underline-offset-4">
        See all customers
      </Link>
    </div>
  );
}
