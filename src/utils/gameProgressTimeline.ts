const DAY_MS = 86400000;
const WINDOW_DAYS = 30;

export const toTimelineDay = (date: string) => Math.floor(Date.parse(date) / DAY_MS);

export const fromTimelineDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

export function getProgressTimeline (
  games: readonly { firstDate: string | null; lastDate: string | null }[],
  requestedStart?: number
) {
  let earliest = Infinity;
  let latest = -Infinity;
  for (const { firstDate, lastDate } of games) {
    if (!firstDate || !lastDate) continue;
    earliest = Math.min(earliest, toTimelineDay(firstDate) - 1);
    latest = Math.max(latest, toTimelineDay(lastDate) + 1);
  }
  if (earliest === Infinity) return undefined;

  const maxStart = Math.max(earliest, latest - WINDOW_DAYS + 1);
  const start = Math.max(earliest, Math.min(requestedStart ?? maxStart, maxStart));
  return { earliest, latest, maxStart, start };
}

export function getProgressWindowEnd (start: number, latest: number) {
  return Math.min(start + WINDOW_DAYS - 1, latest);
}
