import { useDataRevision } from './useDataRevision';
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { AchievementRewardGame, GameDataRow, GameDataWithAch, Percent, ShowAchievementRewards } from '../types';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';

interface Game {
  appid: number;
  last_launch_time: string;
  playtime: number;
  gameName: string;
  all: number;
  gained: number;
  percent: number;
  headerUrl?: string | null;
}

async function readGame(steamId: string, appid: string, language: string, signal: AbortSignal): Promise<Game> {
  const gameData = await ApiService.get<GameDataWithAch>(
    `user/${steamId}/game/${appid}/data?language=${language}&achievements=false`, signal
  );
  const userData = gameData.userData?.[0];
  return {
    appid: Number(appid),
    last_launch_time: userData?.lastLaunchTime ?? '',
    playtime: userData?.playtime ?? 0,
    gameName: gameData.gamename,
    all: gameData.achievementCount ?? 0,
    gained: userData?.gainedAch ?? 0,
    percent: userData?.percent ?? 0,
    headerUrl: gameData.headerUrl
  };
}

export function useGameData (steamId: string | null, appid: string, language: string, showRewards?: ShowAchievementRewards) {
  const { t } = useTranslation();
  const [game, setGame] = useState<Game | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [achievementRevision, setAchievementRevision] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const updatingRef = useRef(false);
  const pageRequest = useRef<AbortController>();

  useLayoutEffect(() => {
    const controller = new AbortController();
    pageRequest.current = controller;
    return () => controller.abort();
  }, [steamId, appid, language]);

  const fetchUpdatedGameData = useCallback(async () => {
    const signal = pageRequest.current?.signal;
    if (!steamId || !game || !signal || signal.aborted || updatingRef.current) return;
    updatingRef.current = true;
    setIsUpdating(true);
    try {
      const response = await ApiService.put<(GameDataRow & { reward?: AchievementRewardGame; accountProgress?: Percent }) | null>(
        `steam-api/all-user-ach-data/${steamId}/game/${appid}?lang=${language}`
      );
      ApiService.invalidateAccount(steamId);
      if (response?.reward?.achievements.length) {
        showRewards?.([response.reward], response.accountProgress);
      }

      if (signal.aborted) return;

      setAchievementRevision(revision => revision + 1);
      if (!response?.reward?.achievements.length) {
        if (response && response.unlockedCount !== undefined) {
          toast.success(`${t('GameUpdateSuccess')}\n${t('Gained')} ${response.unlockedCount - game.gained}`);
        } else {
          toast.warn(t('noGames'));
        }
      }

      const refreshed = await readGame(steamId, appid, language, signal);
      if (!signal.aborted) setGame(refreshed);
    } catch (error) {
      if (!signal.aborted) {
        logger.error('Error updating game data', error);
        toast.error(t('connectionError'));
      }
    } finally {
      updatingRef.current = false;
      if (!signal.aborted) setIsUpdating(false);
    }
  }, [appid, game, language, showRewards, steamId, t]);

  const dataRevision = useDataRevision();
  useEffect(() => {
    if (!steamId || !appid) {
      setLoaded(true);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    void readGame(steamId, appid, language, signal)
      .then(data => { if (!signal.aborted) setGame(data); })
      .catch(error => {
        if (!signal.aborted) globalThis.alert(error instanceof Error ? error.message : String(error));
      })
      .finally(() => { if (!signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, [steamId, appid, language, dataRevision]);

  return { game, loaded, fetchUpdatedGameData, achievementRevision, isUpdating };
}
