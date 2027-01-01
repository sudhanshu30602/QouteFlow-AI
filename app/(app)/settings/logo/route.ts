import { ApiError, apiFile } from "@/lib/api/client";

/** Passes the company logo through from the backend. */
export async function GET() {
  try {
    const res = await apiFile("/v1/settings/logo");
    return new Response(res.body, {
      headers: { "content-type": "image/png", "x-content-type-options": "nosniff", "cache-control": "private, no-store" },
    });
  } catch (err) {
    if (err instanceof ApiError) {
      return new Response(err.message, { status: err.status, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    throw err;
  }
}
