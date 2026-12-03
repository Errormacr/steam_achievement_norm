import { useDataRevision } from './useDataRevision';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';
import { RareAchievementCount } from '../types';
import { HistogramValue } from '../types/sharedProps';
import { logger } from '../utils/logger';

export function useAchRareHistogramData(gameAppid?: number, enabled = true) {
  const [result, setResult] = useState<{ path: string; data: HistogramValue[]; error: Error | null }>();
  const { i18n } = useTranslation();
  const language = i18n.language;

  const dataRevision = useDataRevision();
  const steamId = localStorage.getItem('steamId');
  const query = new URLSearchParams({
    percents: [1, ...Array.from({ length: 19 }, (_, index) => (index + 1) * 5)].join(','),
    language
  });
  if (gameAppid) query.set('appid', String(gameAppid));
  const path = enabled && steamId ? `user/achievements-rare-count/${steamId}?${query}` : undefined;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    ApiService.get<RareAchievementCount>(path, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) setResult({
          path, error: null,
          data: Object.entries(response).map(([key, count]) => ({ count, name: `${key}%` }))
        });
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          logger.error('Failed to fetch rare achievement count', err);
          setResult({ path, data: [], error: err });
        }
      });
    return () => controller.abort();
  }, [path, dataRevision]);

  const current = result?.path === path ? result : undefined;
  return { data: current?.data ?? [], isLoading: Boolean(path && !current), error: current?.error ?? null };
}
