import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/** Reads a page cursor from the URL. Anything else is ignored. */
export const readBefore = (value: string | string[] | undefined) =>
  typeof value === "string" && /^[1-9]\d{0,14}$/.test(value) ? Number(value) : undefined;

export function ActivityPages({ url, before, next, older = "Older activity" }: {
  url: (before?: number) => string;
  before?: number;
  next: number | null;
  older?: string;
}) {
  if (!before && !next) return null;
  return (
    <div className="flex gap-2">
      {before && (
        <Link href={url()} className={buttonVariants({ variant: "ghost" })}>
          Back to the newest
        </Link>
      )}
      {next && (
        <Link href={url(next)} className={buttonVariants({ variant: "outline" })}>
          {older}
        </Link>
      )}
    </div>
  );
}
