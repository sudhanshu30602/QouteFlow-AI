import { ApiError, apiFile } from "@/lib/api/client";

/** Passes the RFQ's original file through from the backend. */
export async function GET(_request: Request, ctx: RouteContext<"/rfqs/[id]/document">) {
  const { id } = await ctx.params;
  try {
    const res = await apiFile(`/v1/rfqs/${encodeURIComponent(id)}/document`);
    return new Response(res.body, {
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/octet-stream",
        "content-disposition": res.headers.get("content-disposition") ?? "inline",
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof ApiError) {
      const status = err.code === "VALIDATION_ERROR" ? 404 : err.status;
      return new Response(err.message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    throw err;
  }
}
