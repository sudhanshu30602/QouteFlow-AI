/** Fixed time zone: these render on the server, which doesn't know the reader's. */
const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const number = new Intl.NumberFormat("en", { maximumFractionDigits: 4 });

export const formatDateTime = (iso: string) => `${dateTime.format(new Date(iso))} UTC`;
/** Takes YYYY-MM-DD. The month is spelled out, so 03/04 is never ambiguous. */
export const formatDate = (day: string) => date.format(new Date(`${day}T00:00:00Z`));
export const formatNumber = (n: number) => number.format(n);

/** Compares values the way they are stored: trimmed, and blank is the same as not stated. */
export const sameText = (a: string | null, b: string | null) => (a?.trim() || null) === (b?.trim() || null);
