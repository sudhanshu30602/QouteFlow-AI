"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api/client";
import type { RfqMatches } from "@/lib/api/types";

/** Both return nothing when they worked; the page then re-renders with the stored matches. */
export async function findProducts(rfqId: string): Promise<{ error: string; noProducts: boolean } | undefined> {
  const { error } = await attempt(
    api<RfqMatches>(`/v1/rfqs/${encodeURIComponent(rfqId)}/matches`, { method: "POST", body: {} }),
  );
  if (error) return { error: error.message, noProducts: error.code === "NO_PRODUCTS" };
  refresh();
}

/** `productId` null means nothing in the catalogue fits. */
export async function decide(rfqId: string, itemId: string, productId: string | null): Promise<{ error: string } | undefined> {
  const { error } = await attempt(
    api<RfqMatches>(`/v1/rfqs/${encodeURIComponent(rfqId)}/matches/${encodeURIComponent(itemId)}`, {
      method: "PUT",
      body: { productId },
    }),
  );
  if (error) return { error: error.message };
  refresh();
}
