/** Amount in the quote's currency, with the currency's own number of decimals. */
export function formatMoney(amount: number | null, currency: string, digits: number) {
  if (amount === null) return "not priced";
  return `${currency} ${amount.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** The currency's usual number of decimals, for amounts that come without it. */
export const currencyDigits = (currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;

export const pdfUrl = (quoteId: string, version: number) => `/quotes/${quoteId}/versions/${version}/pdf`;
