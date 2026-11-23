import { useEffect, useState } from 'react';
import { LineSeries } from '@nivo/line';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';

interface GameProgressHistory {
  appid: number;
  name: string;
  firstDate: string;
  lastDate: string;
}

interface GamesPercentsData {
  percents: Record<string, Record<number, number>>;
  names: Record<number, string>;
  firstUnlockDates?: Record<number, string>;
}

type GameProgressSeries = LineSeries & { id: string; firstUnlockDate?: string };
const EMPTY_SERIES: GameProgressSeries[] = [];

const displayName = (appid: number, name?: string) => name?.trim() || `AppID: ${appid}`;

export function useGameProgressHistory () {
  const steamId = localStorage.getItem('steamId');
  const [result, setResult] = useState<{ steamId: string; history: GameProgressHistory[] | null }>();

  useEffect(() => {
    if (!steamId) return;
    let active = true;
    ApiService.get<GameProgressHistory[]>(`user/${steamId}/game-progress-history`)
      .then(history => {
        if (active) setResult({ steamId, history: history.map(game => ({ ...game, name: displayName(game.appid, game.name) })) });
      })
      .catch(error => {
        logger.error('Failed to fetch game progress history', error);
        if (active) setResult({ steamId, history: null });
      });
    return () => { active = false; };
  }, [steamId]);

  const history = result?.steamId === steamId ? result?.history : undefined;
  return { history, isLoading: Boolean(steamId && history === undefined), failed: history === null };
}

function processGamesData ({ percents, names, firstUnlockDates }: GamesPercentsData): GameProgressSeries[] {
  const dates = Object.keys(percents);
  const gameIds = new Set<number>();
  for (const daily of Object.values(percents)) {
    for (const appid of Object.keys(daily)) gameIds.add(Number(appid));
  }

  return Array.from(gameIds, appid => {
    let lastKnownPercent: number | null = null;
    return {
      id: displayName(appid, names[appid]),
      firstUnlockDate: firstUnlockDates?.[appid],
      data: dates.map(date => {
        lastKnownPercent = percents[date][appid] ?? lastKnownPercent;
        return { x: date, y: lastKnownPercent };
      })
    };
  });
}

export function useGamesPercentsByTime (startDate: string, endDate: string) {
  const steamId = localStorage.getItem('steamId');
  const path = steamId && startDate && endDate && startDate <= endDate
    ? `user/${steamId}/games-percents-by-time?startDate=${startDate}&endDate=${endDate}`
    : undefined;
  const [result, setResult] = useState<{ steamId: string; path: string; data: GameProgressSeries[]; error?: Error }>();

  useEffect(() => {
    if (!steamId || !path) return;
    let active = true;
    ApiService.get<GamesPercentsData>(path).then(response => {
      if (!active) return;
      const data = response?.percents && response?.names ? processGamesData(response) : EMPTY_SERIES;
      setResult({ steamId, path, data });
    }).catch(error => {
      if (!active) return;
      logger.error('Failed to fetch games percents by time', error);
      setResult({ steamId, path, data: EMPTY_SERIES, error });
    });

    return () => { active = false; };
  }, [steamId, path]);

  const previous = path && result?.steamId === steamId ? result : undefined;
  return {
    data: previous?.data ?? EMPTY_SERIES,
    isLoading: Boolean(path && previous?.path !== path),
    error: previous?.path === path ? previous?.error : undefined
  };
}
