import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

/** A failed backend call. `message` is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    /** Set when extraction failed but the RFQ was saved. */
    public readonly rfqId?: string,
    /** Every problem the backend listed, e.g. one per CSV line. */
    public readonly details: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// The backend limits an extraction to 60 s; leave it time to answer.
const TIMEOUT_MS = 75_000;

function apiUrl(path: string): string {
  const base =
    process.env.QUOTEFLOW_API_URL ??
    (process.env.NODE_ENV === "development" ? "http://127.0.0.1:4000" : undefined);
  if (!base) throw new Error("QUOTEFLOW_API_URL is not set");
  return new URL(path, base).href;
}

/** Sends a request to the backend with the signed-in user's token. */
async function backendFetch(path: string, init?: { method: "POST" | "PUT"; body: unknown }): Promise<Response> {
  const cookieStore = await cookies();
  // Supabase compares the token expiry with the clock as soon as the client is created,
  // which can't be prerendered. Must come after cookies() and before createClient().
  await io();
  const supabase = createClient(cookieStore);
  const { data } = await supabase.auth.getSession();
  if (!data.session) redirect("/login");

  try {
    return await fetch(apiUrl(path), {
      method: init?.method ?? "GET",
      headers: {
        authorization: `Bearer ${data.session.access_token}`,
        ...(init && { "content-type": "application/json" }),
      },
      body: init && JSON.stringify(init.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    console.error("Backend request failed:", path, err);
    throw new ApiError(503, "BACKEND_UNREACHABLE", "The QuoteFlow server isn't responding. Try again in a moment.");
  }
}

/** A binary download (e.g. a PDF), passed through as the backend sent it. */
export async function apiFile(path: string): Promise<Response> {
  const res = await backendFetch(path);
  return res.ok ? res : failure(path, res);
}

/**
 * Calls the backend as the signed-in user. The backend verifies the token and
 * decides what the user may see; nothing here is an authorization check.
 */
export async function api<T>(path: string, init?: { method: "POST" | "PUT"; body: unknown }): Promise<T> {
  const res = await backendFetch(path, init);
  if (res.ok) return (await res.json().catch(() => null)) as T;
  return failure(path, res);
}

/** Turns an error response into an ApiError (or a redirect). */
async function failure(path: string, res: Response): Promise<never> {
  const body = await res.json().catch(() => null);
  const error = body?.error ?? {};
  // Usually a list of problems; some errors carry an object instead.
  const details: { message?: string }[] = Array.isArray(error.details) ? error.details : [];
  if (error.code === "NO_ORGANIZATION") redirect("/welcome");
  if (error.code === "ACCESS_TURNED_OFF") redirect("/no-access");
  if (res.status === 401) {
    throw new ApiError(401, error.code ?? "UNAUTHORIZED", "Your session is no longer valid. Sign out and sign in again.");
  }
  if (res.status >= 500 && error.code !== "EXTRACTION_FAILED") {
    console.error("Backend error:", path, res.status, error.code);
    throw new ApiError(res.status, error.code ?? "INTERNAL", "Something went wrong on the server. Try again in a moment.");
  }
  throw new ApiError(
    res.status,
    error.code ?? "UNKNOWN",
    // Validation details name the actual problem; the top-level message is generic.
    details[0]?.message ?? error.message ?? "The request failed.",
    error.rfqId,
    details.flatMap((d) => d.message ?? []),
  );
}

/** Turns an ApiError into a value so pages can render it. Redirects still throw. */
export async function attempt<T>(
  promise: Promise<T>,
): Promise<{ data: T; error: null } | { data: null; error: ApiError }> {
  try {
    return { data: await promise, error: null };
  } catch (err) {
    if (err instanceof ApiError) return { data: null, error: err };
    throw err;
  }
}
