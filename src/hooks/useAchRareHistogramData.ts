import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';
import { RareAchievementCount } from '../types';
import { HistogramValue } from '../types/sharedProps';
import { logger } from '../utils/logger';

export function useAchRareHistogramData(gameAppid?: number) {
  const [data, setData] = useState<HistogramValue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { i18n } = useTranslation();
  const language = i18n.language;

  useEffect(() => {
    let active = true;
    const steamId = localStorage.getItem('steamId');
    if (!steamId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const percents = [1, ...Array.from({ length: 19 }, (_, index) => (index + 1) * 5)];
    const query = new URLSearchParams({ percents: percents.join(','), language });

    if (gameAppid) {
      query.set('appid', String(gameAppid));
    }

    ApiService.get<RareAchievementCount>(`user/achievements-rare-count/${steamId}?${query}`)
      .then((response) => {
        if (active) setData(Object.entries(response).map(([key, item]) => ({ count: item, name: `${key}%` })));
      })
      .catch((err) => {
        if (active) {
          logger.error('Failed to fetch rare achievement count', err);
          setError(err);
          setData([]);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [gameAppid, language]);

  return { data, isLoading, error };
}
