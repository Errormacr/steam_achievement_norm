import React, { useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ScrollToTopButton from './ScrollToTopButton';
import Header from './Header';
import AchievementRewards from '../features/AchievementRewards';
import type { AchievementRewardGame, Percent, ShowAchievementRewards } from '../types';
import '../styles/scss/Layout.scss';

export interface LayoutContext {
  showRewards: ShowAchievementRewards;
  canReturnToRewards: boolean;
}

interface RewardBatch {
  id: string;
  games: AchievementRewardGame[];
  accountProgress?: Percent;
  returnPoint?: { locationKey: string; scrollTop: number };
}

const Layout: React.FC = () => {
  const [dataRevision, setDataRevision] = useState(0);
  const [rewardQueue, setRewardQueue] = useState<RewardBatch[]>([]);
  const location = useLocation();
  const refreshPage = useCallback(() => setDataRevision(revision => revision + 1), []);
  const showRewards = useCallback<ShowAchievementRewards>((games, accountProgress) => {
    if (!games.length) return;
    const batch = { id: globalThis.crypto.randomUUID(), games, accountProgress };
    setRewardQueue(queue => [...queue, batch]);
  }, []);
  const currentReward = rewardQueue.find(batch => batch.returnPoint?.locationKey === location.key) ??
    rewardQueue.find(batch => !batch.returnPoint);
  const outletContext: LayoutContext = {
    showRewards,
    canReturnToRewards: rewardQueue.some(batch => batch.id === location.state?.achievementRewardBatchId && batch.returnPoint != null)
  };
  return (
    <>
      <Header onDataUpdated={refreshPage} showRewards={showRewards} rewardsVisible={Boolean(currentReward)} />
      <main className="main-content">
        <ScrollToTopButton />
        <ToastContainer />
        <Outlet key={dataRevision} context={outletContext} />
      </main>
      {currentReward && (
        <AchievementRewards key={currentReward.id} batchId={currentReward.id} rewards={currentReward.games}
          accountProgress={currentReward.accountProgress}
          restoredScrollTop={currentReward.returnPoint?.scrollTop}
          onNavigate={scrollTop => setRewardQueue(queue => queue.map(batch => batch.id === currentReward.id
            ? { ...batch, returnPoint: { locationKey: location.key, scrollTop } }
            : batch))}
          onClose={() => setRewardQueue(queue => queue.filter(batch => batch.id !== currentReward.id))} />
      )}
    </>
  );
};

export default Layout;
