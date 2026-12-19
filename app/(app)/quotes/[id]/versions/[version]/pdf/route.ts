import { ApiError, apiFile } from "@/lib/api/client";

/** Passes the backend's PDF through, so the browser never needs the backend URL or the token. */
export async function GET(_request: Request, ctx: RouteContext<"/quotes/[id]/versions/[version]/pdf">) {
  const { id, version } = await ctx.params;
  if (!/^\d{1,6}$/.test(version)) return new Response("Not found", { status: 404 });
  try {
    const res = await apiFile(`/v1/quotes/${encodeURIComponent(id)}/versions/${version}/pdf`);
    return new Response(res.body, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": res.headers.get("content-disposition") ?? "inline",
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
