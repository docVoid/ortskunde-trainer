const DISPLAY_LOCALE = "de-DE";
const DATE_FORMAT = new Intl.DateTimeFormat(DISPLAY_LOCALE, { dateStyle: "medium" });
const DATE_TIME_FORMAT = new Intl.DateTimeFormat(DISPLAY_LOCALE, { dateStyle: "medium", timeStyle: "short" });

export function formatDate(isoDate: string): string {
  return DATE_FORMAT.format(new Date(isoDate));
}

export function formatDateTime(isoDate: string): string {
  return DATE_TIME_FORMAT.format(new Date(isoDate));
}
