import React, { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ScrollToTopButton from './ScrollToTopButton';
import Header from './Header';
import AchievementRewards from '../features/AchievementRewards';
import type { AchievementRewardGame, Percent, ShowAchievementRewards } from '../types';
import '../styles/scss/Layout.scss';

const Layout: React.FC = () => {
  const [dataRevision, setDataRevision] = useState(0);
  const [rewardQueue, setRewardQueue] = useState<{ id: string; games: AchievementRewardGame[]; accountProgress?: Percent }[]>([]);
  const refreshPage = useCallback(() => setDataRevision(revision => revision + 1), []);
  const showRewards = useCallback<ShowAchievementRewards>((games, accountProgress) => {
    if (!games.length) return;
    const batch = { id: globalThis.crypto.randomUUID(), games, accountProgress };
    setRewardQueue(queue => [...queue, batch]);
  }, []);
  const currentReward = rewardQueue[0];
  return (
    <>
      <Header onDataUpdated={refreshPage} showRewards={showRewards} rewardsVisible={Boolean(currentReward)} />
      <main className="main-content">
        <ScrollToTopButton />
        <ToastContainer />
        <Outlet key={dataRevision} context={showRewards} />
      </main>
      {currentReward && (
        <AchievementRewards key={currentReward.id} rewards={currentReward.games}
          accountProgress={currentReward.accountProgress}
          onClose={() => setRewardQueue(queue => queue.slice(1))} />
      )}
    </>
  );
};

export default Layout;
