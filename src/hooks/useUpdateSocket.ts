import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import i18n from 'i18next';
import { AchievementRewardGame, InitialImportPhase, Percent, ProfileUpdateResponse, ShowAchievementRewards, UpdateErrorEvent, UpdateGameEvent, UpdateStatusEvent } from '../types';
import { useSocket } from '../features/SocketProvider';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';
import { clearPendingInitialImport, hasPendingInitialImport } from '../utils/initialAccountImport';

type JobEvent<T> = T & { jobId?: string };

interface UpdateJob {
  id: string;
  steamId: string;
  type: string;
  initialImport: boolean;
  rewards: Map<number, AchievementRewardGame>;
  accountProgress?: Percent;
}

export function useUpdateSocket (rerender: () => void, showRewards: ShowAchievementRewards) {
  const socket = useSocket();
  const { t } = useTranslation();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [gameCount, setGameCount] = useState<number | null>(null);
  const [finishedGameCount, setFinishedGameCount] = useState(0);
  const [updatedGames, setUpdatedGames] = useState<string[]>([]);
  const [updateErrors, setUpdateErrors] = useState<string[]>([]);
  const [isError, setIsError] = useState(false);
  const [initialImportResult, setInitialImportResult] = useState<'failed' | 'completed'>();
  const activeJob = useRef<UpdateJob>();
  const automaticAttempts = useRef(new Set<string>());

  const startUpdate = useCallback(async (requestedType: string) => {
    const steamId = localStorage.getItem('steamId');
    if (!steamId || activeJob.current) return;
    const initialImport = hasPendingInitialImport(steamId);
    const type = initialImport ? 'all-force' : requestedType;
    if (!socket?.connected) {
      if (initialImport) {
        automaticAttempts.current.delete(steamId);
        setInitialImportResult(undefined);
      }
      socket?.connect();
      if (!initialImport) toast.error(t('connectionError'));
      return;
    }

    const jobId = globalThis.crypto.randomUUID();
    activeJob.current = { id: jobId, steamId, type, initialImport, rewards: new Map() };
    setIsUpdating(true);
    setIsError(false);
    setUpdateErrors([]);
    setGameCount(null);
    setFinishedGameCount(0);
    setUpdatedGames([]);
    const language = i18n.language;

    if (initialImport) {
      setInitialImportResult(undefined);
      socket.emit(type, { steamId, language, jobId });
      return;
    }

    try {
      const profileUpdate = await ApiService.put<ProfileUpdateResponse>(`user/${steamId}/profile`);
      if (profileUpdate.updated) {
        if (profileUpdate.changes.nickname) toast.info(t('nicknameUpdated'));
        if (profileUpdate.changes.avatar) toast.info(t('avatarUpdated'));
      }
    } catch (error) {
      logger.error('Error updating profile', error);
    }

    if (activeJob.current?.id === jobId && socket.connected) {
      socket.emit(type, { steamId, language, jobId });
    }
  }, [socket, t]);

  useEffect(() => {
    if (!socket) return;

    const isCurrentJob = (event: { jobId?: string }) => Boolean(activeJob.current && event.jobId === activeJob.current.id);
    const revealRewards = (job: UpdateJob) => {
      if (job.rewards.size && localStorage.getItem('steamId') === job.steamId) {
        showRewards([...job.rewards.values()], job.accountProgress);
      }
    };
    const handleConnect = () => setIsConnected(true);
    const handleTransportFailure = () => {
      setIsConnected(false);
      const job = activeJob.current;
      const steamId = localStorage.getItem('steamId');
      if (steamId && hasPendingInitialImport(steamId)) setInitialImportResult('failed');
      if (!job) return;
      activeJob.current = undefined;
      revealRewards(job);
      setIsUpdating(false);
      setIsError(true);
      toast.error(t('connectionError'));
    };
    const handleStatus = (data: JobEvent<UpdateStatusEvent>) => {
      const job = activeJob.current;
      if (!job || data.jobId !== job.id) return;
      activeJob.current = undefined;
      revealRewards(job);
      if (data.success && (job.initialImport || job.type === 'recent')) {
        sessionStorage.setItem(`updated:${job.steamId}`, 'true');
      }
      if (job.initialImport) {
        if (data.success) {
          clearPendingInitialImport(job.steamId);
          toast.success(t('initialImportCompleted', { count: data.total }));
        }
        setInitialImportResult(data.success ? 'completed' : 'failed');
      }

      setIsUpdating(false);
      setGameCount(job.initialImport ? data.total : null);
      setFinishedGameCount(job.initialImport ? data.total - data.failed : 0);
      setUpdatedGames([]);
      setIsError(!data.success);

      if (data.failed > 0) {
        setUpdateErrors(data.errors.map((error) => `${error.gamename}: ${error.message}`));
        toast.error(`${t('connectionError')}: ${data.failed}/${data.total}`);
      } else {
        setUpdateErrors([]);
        if (!data.success) toast.error(t('connectionError'));
      }

      ApiService.invalidateAccount(job.steamId);
      rerender();
    };
    const handleChange = (data: JobEvent<Percent>) => {
      const job = activeJob.current;
      if (!job || data.jobId !== job.id) return;
      job.accountProgress = data;
      toast.success(`+ ${data.change.toFixed(2)}% ${t('averageUp')}`);
    };
    const handleGameCount = (data: JobEvent<{ count: number }>) => {
      if (!isCurrentJob(data)) return;
      setGameCount(data.count);
      if (data.count === 0) {
        toast.warn(t('noGames'));
      }
    };
    const handleUpdateGame = (data: JobEvent<UpdateGameEvent>) => {
      const job = activeJob.current;
      if (!job || data.jobId !== job.id) return;
      // The server already excludes the first snapshot of each game.
      // A resumed import can also include new unlocks for games synced earlier.
      if (data.reward?.achievements.length) {
        job.rewards.set(data.reward.appid, data.reward);
      }
      setFinishedGameCount((prev) => prev + 1);
      setUpdatedGames((prev) => [data.gamename, ...prev.slice(0, 19)]);
    };
    const handleUpdateError = (data: JobEvent<UpdateErrorEvent>) => {
      if (!isCurrentJob(data)) return;
      setUpdateErrors((prev) => [`${data.gamename}: ${data.message}`, ...prev.slice(0, 19)]);
      setIsError(true);
    };
    setIsConnected(socket.connected);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleTransportFailure);
    socket.on('status', handleStatus);
    socket.on('change', handleChange);
    socket.on('gameCount', handleGameCount);
    socket.on('updateGame', handleUpdateGame);
    socket.on('updateError', handleUpdateError);
    socket.on('connect_error', handleTransportFailure);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleTransportFailure);
      socket.off('status', handleStatus);
      socket.off('change', handleChange);
      socket.off('gameCount', handleGameCount);
      socket.off('updateGame', handleUpdateGame);
      socket.off('updateError', handleUpdateError);
      socket.off('connect_error', handleTransportFailure);
    };
  }, [socket, rerender, showRewards, t]);

  useEffect(() => {
    const steamId = localStorage.getItem('steamId');
    if (!steamId || !isConnected || automaticAttempts.current.has(steamId)) return;
    const initialImport = hasPendingInitialImport(steamId);
    if (!initialImport && sessionStorage.getItem(`updated:${steamId}`)) return;
    automaticAttempts.current.add(steamId);
    void startUpdate(initialImport ? 'all-force' : 'recent');
  }, [isConnected, startUpdate]);

  const steamId = localStorage.getItem('steamId');
  const initialImportPhase: InitialImportPhase | undefined = initialImportResult ?? (
    steamId && hasPendingInitialImport(steamId) ? (isUpdating ? 'running' : 'waiting') : undefined
  );

  const progressPercent = gameCount && gameCount > 0
    ? ((finishedGameCount / gameCount) * 100)
    : 0;

  return {
    isUpdating,
    startUpdate,
    initialImportPhase,
    dismissInitialImportResult: () => setInitialImportResult(undefined),
    progress: {
      gameCount,
      finishedGameCount,
      updatedGames,
      updateErrors,
      isError,
      isConnected,
      progressPercent
    }
  };
}
