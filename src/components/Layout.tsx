import React, { useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ScrollToTopButton from './ScrollToTopButton';
import Header from './Header';
import AchievementRewards from '../features/AchievementRewards';
import { SanAutoImport } from '../features/SanAutoImport';
import type { ShowAchievementRewards } from '../types';
import { readLatestReward, saveLatestReward } from '../utils/latestAchievementReward';
import type { LatestAchievementReward } from '../utils/latestAchievementReward';
import '../styles/scss/Layout.scss';

export interface LayoutContext {
  dataRevision: number;
  showRewards: ShowAchievementRewards;
  canReturnToRewards: boolean;
  hasLatestReward: boolean;
  openLatestReward: () => void;
}

interface RewardBatch extends LatestAchievementReward {
  replay?: boolean;
  returnPoint?: { locationKey: string; scrollTop: number };
}

const Layout: React.FC = () => {
  const [steamId] = useState(() => localStorage.getItem('steamId'));
  const [latestReward, setLatestReward] = useState(() => steamId ? readLatestReward(steamId) : null);
  const [dataRevision, setDataRevision] = useState(0);
  const [rewardQueue, setRewardQueue] = useState<RewardBatch[]>([]);
  const location = useLocation();
  const refreshPage = useCallback(() => setDataRevision(revision => revision + 1), []);
  const showRewards = useCallback<ShowAchievementRewards>((games, accountProgress) => {
    if (!steamId || localStorage.getItem('steamId') !== steamId ||
      !games.some(game => game.achievements.length > 0)) return;
    const batch = { id: globalThis.crypto.randomUUID(), games, accountProgress };
    saveLatestReward(steamId, batch);
    setLatestReward(batch);
    setRewardQueue(queue => [...queue, batch]);
  }, [steamId]);
  const currentReward = rewardQueue.find(batch => batch.returnPoint?.locationKey === location.key) ??
    rewardQueue.find(batch => !batch.returnPoint);
  const openLatestReward = () => {
    if (!latestReward || localStorage.getItem('steamId') !== steamId) return;
    setRewardQueue(queue => {
      const existing = queue.find(batch => batch.id === latestReward.id);
      if (!existing) return [...queue, { ...latestReward, replay: true }];
      if (!existing.returnPoint || existing.returnPoint.locationKey === location.key) return queue;
      return queue.map(batch => batch === existing ? { ...latestReward, replay: true } : batch);
    });
  };
  const outletContext: LayoutContext = {
    dataRevision,
    showRewards,
    hasLatestReward: Boolean(latestReward),
    openLatestReward,
    canReturnToRewards: rewardQueue.some(batch => batch.id === location.state?.achievementRewardBatchId && batch.returnPoint != null)
  };
  return (
    <>
      <SanAutoImport showRewards={showRewards} onDataUpdated={refreshPage} />
      <Header onDataUpdated={refreshPage} showRewards={showRewards} rewardsVisible={Boolean(currentReward)} />
      <main className="main-content">
        <ScrollToTopButton />
        <ToastContainer />
        <Outlet context={outletContext} />
      </main>
      {currentReward && (
        <AchievementRewards key={currentReward.id} batchId={currentReward.id} rewards={currentReward.games}
          accountProgress={currentReward.accountProgress}
          restoredScrollTop={currentReward.returnPoint?.scrollTop ?? (currentReward.replay ? 0 : undefined)}
          onNavigate={scrollTop => setRewardQueue(queue => queue.map(batch => batch.id === currentReward.id
            ? { ...batch, returnPoint: { locationKey: location.key, scrollTop } }
            : batch))}
          onClose={() => setRewardQueue(queue => queue.filter(batch => batch.id !== currentReward.id))} />
      )}
    </>
  );
};

export default Layout;
