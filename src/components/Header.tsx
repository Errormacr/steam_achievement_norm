import React from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EmojiEventsOutlined from '@mui/icons-material/EmojiEventsOutlined';
import ChangeAccount from '../pages/changeAccount';
import Settings from '../pages/Settings';
import ChangeKey from '../features/ChangeKey';
import UpdateUserData from '../features/UpdateUserData';
import type { ShowAchievementRewards } from '../types';
import '../styles/scss/Header.scss';

const Header: React.FC<{ onDataUpdated: () => void; showRewards: ShowAchievementRewards; rewardsVisible: boolean }> = ({ onDataUpdated, showRewards, rewardsVisible }) => {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const game = matchPath('/GamePage/:appid/:backWindow', pathname);
  const sectionPath = game ? (game.params.backWindow === 'main' ? '/' : '/Games') : pathname;
  const sections = [
    { label: 'Profile', to: '/', pattern: '/' },
    { label: 'Games', to: '/Games', pattern: '/Games' },
    { label: 'AllAch', to: '/Achievements/0/100/undefined/main/undefined', pattern: '/Achievements/*' },
    { label: 'GameStats', to: '/Stats/undefined', pattern: '/Stats/*' }
  ];

  const handleRerender = () => {
    globalThis.location.reload();
  };

  return (
    <header className="header">
      <div className="header-content">
        <Link to="/" className="header-brand">
          <span className="header-brand__icon"><EmojiEventsOutlined aria-hidden="true" /></span>
          <span>Achievement Tracker</span>
        </Link>
        <nav className="header-nav" aria-label={t('mainNavigation')}>
          {sections.map(({ label, to, pattern }) => {
            const isCurrent = Boolean(matchPath(pattern, sectionPath));
            return (
              <Link
                key={label}
                className="header-link"
                to={to}
                aria-current={isCurrent ? (pathname === to ? 'page' : 'location') : undefined}
              >
                {t(label)}
              </Link>
            );
          })}
        </nav>
        <div className="header-actions">
          <ChangeAccount triggerLabel={t('Accounts')} updatePage={handleRerender} />
          <ChangeKey triggerLabel={t('headerApiKey')} />
          <UpdateUserData triggerLabel={t('Update')} rerender={onDataUpdated} showRewards={showRewards} rewardsVisible={rewardsVisible} />
          <Settings />
        </div>
      </div>
    </header>
  );
};

export default Header;
