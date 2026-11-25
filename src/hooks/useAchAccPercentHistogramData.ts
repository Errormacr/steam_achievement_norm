import { useState, useEffect } from 'react';
import { ApiService } from '../services/api.services';
import { TimeAveragePercent } from '../types';
import { HistogramValue } from '../types/sharedProps';
import { logger } from '../utils/logger';

export function useAchAccPercentHistogramData() {
  const [data, setData] = useState<HistogramValue[]>([]);
  const [undatedCount, setUndatedCount] = useState(0);
  const [currentPercent, setCurrentPercent] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const steamId = localStorage.getItem('steamId');
    if (!steamId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    ApiService.get<TimeAveragePercent>(`user/${steamId}/avg-percent-by-time/`)
      .then((response) => {
        setData(Object.entries(response.percents).map(([key, item]) => ({ count: +item.toFixed(2), name: key })));
        setUndatedCount(response.undatedCount);
        setCurrentPercent(response.currentPercent);
      })
      .catch((err) => {
        logger.error('Failed to fetch average percent by time', err);
        setError(err);
        setData([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  return { data, undatedCount, currentPercent, isLoading, error };
}
