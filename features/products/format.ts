import { formatNumber } from "@/features/rfqs/format";
import type { Product } from "@/lib/api/types";

export const formatPrice = (p: Pick<Product, "price" | "currency">) =>
  p.price === null ? null : `${p.currency} ${formatNumber(p.price)}`;

export const formatCost = (p: Pick<Product, "cost" | "currency">) =>
  p.cost == null ? null : `${p.currency ?? ""} ${formatNumber(p.cost)}`.trim();
