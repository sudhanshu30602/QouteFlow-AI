import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Supabase client for Client Components (publishable key only, never a secret). */
export const createClient = () =>
  createBrowserClient(supabaseUrl!, supabaseKey!);
