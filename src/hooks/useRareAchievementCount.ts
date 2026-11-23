import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';
import { RareAchievementCount } from '../types';
import { logger } from '../utils/logger';

export const useRareAchievementCount = (gameAppid?: number) => {
  const { i18n } = useTranslation();
  const steamId = localStorage.getItem('steamId');
  const params = new URLSearchParams({ percents: '5,20,45,60', language: i18n.language });
  if (gameAppid) params.set('appid', String(gameAppid));
  const path = steamId ? `user/achievements-rare-count/${steamId}?${params}` : undefined;
  const [result, setResult] = useState<{ path: string; counts: RareAchievementCount | null }>();

  useEffect(() => {
    if (!path) return;
    let active = true;
    ApiService.get<RareAchievementCount>(path)
      .then(counts => { if (active) setResult({ path, counts }); })
      .catch(error => {
        logger.error('Failed to fetch rare achievement data', error);
        if (active) setResult({ path, counts: null });
      });
    return () => { active = false; };
  }, [path]);

  const counts = result?.path === path ? result?.counts : undefined;
  return { counts, isLoading: Boolean(path && counts === undefined), failed: counts === null };
};
