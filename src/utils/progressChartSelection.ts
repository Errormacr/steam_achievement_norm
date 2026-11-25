import type { ProgressChartGame } from '../types';

const legacyKey = 'selectedGamesForPercentsChart';
const accountKey = (steamId: string) => `${legacyKey}:${steamId}`;

function readArray(key: string): unknown[] | null {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return null;
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readProgressSelection(steamId: string): number[] | null {
  const values = readArray(accountKey(steamId));
  return values === null ? null : [...new Set(values.filter((id): id is number =>
    typeof id === 'number' && Number.isSafeInteger(id) && id > 0
  ))];
}

export function readLegacyProgressSelection(games: readonly ProgressChartGame[]): number[] | null {
  const names = readArray(legacyKey);
  if (!names || !games.length) return null;
  if (!names.length) return [];

  const firstAppidByName = new Map<string, number>();
  for (const { appid, name } of games) {
    firstAppidByName.set(name, Math.min(firstAppidByName.get(name) ?? appid, appid));
  }
  const appids = new Set<number>();
  for (const name of names) {
    const appid = typeof name === 'string' ? firstAppidByName.get(name) : undefined;
    if (appid !== undefined) appids.add(appid);
  }
  return appids.size ? [...appids] : null;
}

export function saveProgressSelection(steamId: string, appids: number[]) {
  localStorage.setItem(accountKey(steamId), JSON.stringify(appids));
}

export function clearLegacyProgressSelection() {
  localStorage.removeItem(legacyKey);
}
