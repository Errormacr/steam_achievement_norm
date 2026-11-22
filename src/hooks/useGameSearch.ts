import { useEffect, useState } from 'react';
import { ApiService } from '../services/api.services';
import { Game } from '../types';

export const useGameSearch = (appid: string) => {
  const [result, setResult] = useState<{ appid: string; gamename: string } | null>(null);

  useEffect(() => {
    setResult(null);
    if (!appid) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const game = await ApiService.get<Game>(`steam-api/game-by-appid/${appid}`);
        if (!cancelled) setResult({ appid, gamename: game?.gamename || '' });
      } catch {
        if (!cancelled) setResult({ appid, gamename: '' });
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [appid]);

  const match = result?.appid === appid ? result : null;
  return {
    gamename: match?.gamename ?? '',
    loading: Boolean(appid && !match),
    notFound: Boolean(match && !match.gamename)
  };
};
