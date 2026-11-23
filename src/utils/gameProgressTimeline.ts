const DAY_MS = 86400000;
const WINDOW_DAYS = 30;

export const toTimelineDay = (date: string) => Math.floor(Date.parse(date) / DAY_MS);

export const fromTimelineDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

export function getProgressTimeline (
  games: readonly { firstDate: string; lastDate: string }[],
  requestedStart?: number
) {
  if (!games.length) return undefined;

  const earliest = Math.min(...games.map(game => toTimelineDay(game.firstDate))) - 1;
  const latest = Math.max(...games.map(game => toTimelineDay(game.lastDate))) + 1;
  const maxStart = Math.max(earliest, latest - WINDOW_DAYS + 1);
  const start = Math.max(earliest, Math.min(requestedStart ?? maxStart, maxStart));
  return { earliest, latest, maxStart, start };
}

export function getProgressWindowEnd (start: number, latest: number) {
  return Math.min(start + WINDOW_DAYS - 1, latest);
}
