import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const SIGNED_OUT_ONLY = ["/login", "/signup"];
const isPublic = (path: string) => SIGNED_OUT_ONLY.includes(path) || path.startsWith("/auth/");

/**
 * Refreshes the Supabase auth session on every request and sends visitors to
 * the right side of sign-in. Called from the root proxy.ts (Next 16 renamed
 * middleware to proxy). This is for navigation only: the backend enforces access.
 */
export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Required: this call is what refreshes an expired session token.
  // Do not put code between createServerClient and getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Server Actions (POST) handle a missing session themselves.
  if (request.method !== "GET") return supabaseResponse;

  const path = request.nextUrl.pathname;
  const target =
    !user && !isPublic(path) ? "/login" : user && SIGNED_OUT_ONLY.includes(path) ? "/dashboard" : null;
  if (!target) return supabaseResponse;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Keep refreshed or cleared session cookies.
  supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
};
