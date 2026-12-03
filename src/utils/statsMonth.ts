export const isStatsMonth = (value: string | null | undefined): value is string =>
  typeof value === 'string' && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);

export const currentStatsMonth = () => new Date().toISOString().slice(0, 7);

export function shiftStatsMonth (month: string, delta: number) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

export function formatStatsMonth (month: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(`${month}-01T00:00:00Z`));
}
