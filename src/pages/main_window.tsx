import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

import LastAchContainer from '../features/LastAchContainer';
import CircularProgressSVG from '../components/CircularProgressSVG';
import GameCard from '../components/GameCard';
import ChangeAccount from './changeAccount';
import { ApiService } from '../services/api.services';
import { UserData } from '../types';
import { logger } from '../utils/logger';
import UserAvatar from '../components/UserAvatar';
import '../utils/translate';
import '../styles/scss/MainWindow.scss';

export default function App () {
  const { t } = useTranslation();
  const { state } = useLocation();
  const steamId = localStorage.getItem('steamId');
  const [profile, setProfile] = useState<UserData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const profileScrollY: unknown = state?.profileScrollY;

  useLayoutEffect(() => {
    if (profile && typeof profileScrollY === 'number') {
      window.scrollTo(0, profileScrollY);
    }
  }, [profile, profileScrollY]);

  useEffect(() => {
    if (!steamId) return;

    let active = true;
    ApiService.get<UserData>(`user/${steamId}/data`)
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((error) => {
        logger.error('Error updating user data', error);
        if (active) setLoadFailed(true);
      });

    return () => {
      active = false;
    };
  }, [steamId]);

  if (!steamId) {
    return (
      <div className="main-window">
        <section className="profile-empty">
          <h1>{t('Profile')}</h1>
          <p>{t('profileChooseAccountPrompt')}</p>
          <ChangeAccount triggerLabel={t('profileChooseAccount')} updatePage={() => window.location.reload()} />
        </section>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="main-window">
        <section className="profile-empty">
          <h1>{t('Profile')}</h1>
          <p role={loadFailed ? 'alert' : 'status'}>{t(loadFailed ? 'LoadFail' : 'loading')}</p>
        </section>
      </div>
    );
  }

  const { user, achCount, gameCount } = profile;
  const recentGames = user.gameDatas ?? [];

  return (
    <div className="main-window">
      <section className="user-profile">
        <div className="user-info">
          <UserAvatar alt={user.nickname} className="avatar" src={user.avatarLarge} />
          <div className="user-details">
            <h1 className="nickname">{user.nickname}</h1>
            <div className="stats">
              <div className="stat-item">
                <span className="stat-label">{t('Ach')}</span>
                <span className="stat-value">{achCount}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">{t('Games')}</span>
                <span className="stat-value">{gameCount}</span>
              </div>
            </div>
          </div>
          <div className="progress-section">
            <div className="profile-progress">
              <CircularProgressSVG percent={user.percent} size={150} strokeWidth={15} />
              <div className="profile-progress__title">{t('AveragePercent')}</div>
              <div className="profile-progress__subtitle">
                {t('AveragePercentChange')}: {(user.lastAvgPercentChange >= 0 ? '+' : '') + user.lastAvgPercentChange.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="content-section">
        <section className="recent-games">
          <h2>{t('RecentGames')}</h2>
          <div className="game-cards">
            {recentGames.slice(0, 6).map((game) => (
              <GameCard key={game.appid} appid={game.appid} backWindow="main" />
            ))}
          </div>
        </section>
        <section className="last-achievements">
          <h2>{t('LastAchievements')}</h2>
          <LastAchContainer steamId={steamId} />
        </section>
      </div>
    </div>
  );
}
