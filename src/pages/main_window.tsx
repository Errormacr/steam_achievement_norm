import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import { FaArrowRight, FaUserPlus } from 'react-icons/fa';

import LastAchContainer from '../features/LastAchContainer';
import { NearlyCompletedGames } from '../features/NearlyCompletedGames';
import { PinnedGoals } from '../features/PinnedGoals';
import CircularProgressSVG from '../components/CircularProgressSVG';
import type { GameCardSummary } from '../components/GameCard';
import GameCard from '../components/GameCard';
import ChangeAccount from './changeAccount';
import { clearActiveSteamAccount } from './changeAccount.helpers';
import { ApiError, ApiService } from '../services/api.services';
import { UserData } from '../types';
import { logger } from '../utils/logger';
import UserAvatar from '../components/UserAvatar';
import { UndatedAchievementsLink } from '../components/UndatedAchievementsLink';
import type { LayoutContext } from '../components/Layout';
import { clearLatestReward } from '../utils/latestAchievementReward';
import '../utils/translate';
import '../styles/scss/MainWindow.scss';

export default function App () {
  const { t, i18n } = useTranslation();
  const { state } = useLocation();
  const layout = useOutletContext<LayoutContext>();
  const [steamId, setSteamId] = useState(() => localStorage.getItem('steamId'));
  const [profile, setProfile] = useState<UserData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const profileScrollY: unknown = state?.profileScrollY;

  const [nearlyIds, setNearlyIds] = useState<number[]>();
  const [goalIds, setGoalIds] = useState<number[]>();
  const [cards, setCards] = useState<{ scope: string; summaries: Map<number, GameCardSummary> }>();
  const [cardsError, setCardsError] = useState(false);
  const scope = JSON.stringify([steamId, i18n.language]);
  const ids = profile && nearlyIds && goalIds
    ? [...new Set([...(profile.user.gameDatas ?? []).map(game => game.appid), ...nearlyIds, ...goalIds])].sort((a, b) => a - b).join(',')
    : undefined;
  useEffect(() => {
    if (!steamId || !ids) return;
    const controller = new AbortController();
    const appids = ids.split(',');
    const paths = [];
    for (let offset = 0; offset < appids.length; offset += 100) {
      const query = new URLSearchParams({ appids: appids.slice(offset, offset + 100).join(','), language: i18n.language });
      paths.push('user/' + encodeURIComponent(steamId) + '/game-card-summaries?' + query);
    }
    setCardsError(false);
    void Promise.all(paths.map(path => ApiService.get<GameCardSummary[]>(path, controller.signal))).then(results => {
      if (!controller.signal.aborted) {
        setCards({ scope, summaries: new Map(results.flat().map(game => [game.appid, game])) });
      }
    }).catch(() => { if (!controller.signal.aborted) setCardsError(true); });
    return () => controller.abort();
  }, [steamId, i18n.language, scope, ids, layout?.dataRevision]);
  const summaries = cards?.scope === scope ? cards.summaries : new Map<number, GameCardSummary>();

  const profileLoaded = profile !== null;
  useLayoutEffect(() => {
    if (profileLoaded && typeof profileScrollY === 'number') {
      window.scrollTo(0, profileScrollY);
    }
  }, [profileLoaded, profileScrollY]);

  useEffect(() => {
    if (!steamId) return;

    let active = true;
    const resetMissingAccount = () => {
      ApiService.invalidateAccount(steamId);
      clearLatestReward(steamId);
      clearActiveSteamAccount(steamId);
      setSteamId(null);
    };
    ApiService.get<UserData>(`user/${steamId}/data`)
      .then((data) => {
        if (!active) return;
        if (data?.user) setProfile(data);
        else resetMissingAccount();
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          resetMissingAccount();
          return;
        }
        logger.error('Error updating user data', error);
        setLoadFailed(true);
      });

    return () => {
      active = false;
    };
  }, [steamId, layout?.dataRevision]);

  if (!steamId) {
    return (
      <div className="main-window">
        <h1 className="profile-title">{t('Profile')}</h1>
        <section className="profile-empty">
          <span className="profile-empty__icon" aria-hidden="true"><FaUserPlus /></span>
          <h2>{t('profileChooseAccount')}</h2>
          <p>{t('profileChooseAccountPrompt')}</p>
          <ChangeAccount triggerLabel={t('profileChooseAccount')} updatePage={() => window.location.reload()} />
        </section>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="main-window">
        <h1 className="profile-title">{t('Profile')}</h1>
        <section className="profile-empty">
          <p role={loadFailed ? 'alert' : 'status'}>{t(loadFailed ? 'LoadFail' : 'loading')}</p>
        </section>
      </div>
    );
  }

  const { user, achCount, gameCount, undatedAchCount = 0 } = profile;
  const recentGames = user.gameDatas ?? [];
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const change = user.lastAvgPercentChange;
  const formattedChange = change.toLocaleString(locale, { signDisplay: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="main-window">
      <div className="profile-heading">
        <h1 className="profile-title">{t('Profile')}</h1>
        <p>{t('profileSubtitle')}</p>
      </div>
      <section className="user-profile">
        <div className="profile-account">
          <UserAvatar alt={user.nickname} className="avatar" src={user.avatarLarge} />
          <div className="user-details">
            <h2 className="nickname">{user.nickname}</h2>
            <p>{t('profileSteamAccount')}</p>
          </div>
        </div>
        <dl className="profile-stats">
          <div>
            <dt>{t('Ach')}</dt>
            <dd>{achCount.toLocaleString(locale)}</dd>
          </div>
          <div>
            <dt>{t('Games')}</dt>
            <dd>{gameCount.toLocaleString(locale)}</dd>
          </div>
        </dl>
        <div className="profile-progress">
          <CircularProgressSVG percent={user.percent} size={112} strokeWidth={8} />
          <div>
            <p className="profile-progress__title">{t('AveragePercent')}</p>
            <p className="profile-progress__subtitle" data-positive={change >= 0}>
              {t('AveragePercentChange')}: {formattedChange}%
            </p>
          </div>
        </div>
      </section>
      {cardsError && <p role="alert">{t("LoadFail")}</p>}
      <NearlyCompletedGames steamId={steamId} summaries={summaries} onGames={setNearlyIds} />
      <PinnedGoals steamId={steamId} summaries={summaries} onGames={setGoalIds} />
      <div className="content-section">
        <section className="recent-games">
          <div className="profile-section-heading">
            <h2>{t('RecentGames')}</h2>
            <Link className="profile-link" to="/Games">{t('profileAllGames')} <FaArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="game-cards">
            {recentGames.slice(0, 6).map((game) => (
              <GameCard key={game.appid} appid={game.appid} backWindow="main" summary={summaries.get(game.appid)} waitForSummary />
            ))}
          </div>
        </section>
        <section className="last-achievements">
          <div className="profile-section-heading">
            <h2>{t('LastAchievements')}</h2>
            {layout.hasLatestReward && (
              <button type="button" className="profile-link" onClick={layout.openLatestReward}>
                {t('viewLatestReward')}
              </button>
            )}
          </div>
          <div className="profile-feed">
            <LastAchContainer steamId={steamId} />
            <UndatedAchievementsLink count={undatedAchCount} backWindow="main" className="profile-link" />
            <Link className="profile-link" to="/Achievements/0/100/undefined/main/undefined">
              {t('profileAllAchievements')} <FaArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
