import { useDataRevision } from './useDataRevision';
import { useEffect, useState } from 'react';
import { ApiService } from '../services/api.services';
import { HistogramValue } from '../types/sharedProps';
import { TimeAchievementCount } from '../types';
import { logger } from '../utils/logger';

export const useTimeAchievementHistogramData = (gameAppid?: number) => {
  const [data, setData] = useState<HistogramValue[]>([]);
  const [undatedCount, setUndatedCount] = useState(0);

  const dataRevision = useDataRevision();
  useEffect(() => {
    let isMounted = true;
    const steamId = localStorage.getItem('steamId');
    if (!steamId) return;

    const gameUrl = gameAppid ? `?appid=${gameAppid}` : '';
    ApiService.get<TimeAchievementCount[]>(`user/${steamId}/achievements-count-by-time${gameUrl}`)
      .then((data) => {
        if (isMounted) {
          setData(data.flatMap(item => item.date === null ? [] : [{ count: item.count, name: item.date }]));
          setUndatedCount(data.find(item => item.date === null)?.count ?? 0);
        }
      })
      .catch(error => {
        logger.error('Failed to fetch time achievement data', error);
      });

    return () => {
      isMounted = false;
    };
  }, [gameAppid, dataRevision]);

  return { data, undatedCount };
};
