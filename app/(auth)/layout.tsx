export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/50 px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-sm font-semibold tracking-tight">QuoteFlow</p>
        <div className="rounded-xl border bg-card p-6">{children}</div>
      </div>
    </main>
  );
}
