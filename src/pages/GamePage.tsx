import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ArrowBack } from '@mui/icons-material';
import i18n from 'i18next';
import { Container, Button } from '@mui/material';
import GameHeader from '../components/GameHeader';
import ActionBar from '../components/ActionBar';
import { GoalButton } from '../components/GoalButton';
import { useGameData } from '../hooks/useGameData';
import { GameMilestones } from '../features/GameMilestones';
import AchievementsDisplay from '../features/AchievementsDisplay';
import type { LayoutContext } from '../components/Layout';
import '../styles/scss/PageShell.scss';
import '../styles/scss/GamePage.scss';

const GamePage: React.FC = () => {
  const { appid = '' } = useParams<{ appid: string }>();
  const { i18n: { language } } = useTranslation();
  const steamId = localStorage.getItem('steamId');

  return <GamePageContent key={`${steamId}:${appid}:${language}`} steamId={steamId} appid={appid} language={language} />;
};

const GamePageContent: React.FC<{ steamId: string | null; appid: string; language: string }> = ({ steamId, appid, language }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { backWindow } = useParams<{ backWindow: string }>();
  const layout = useOutletContext<LayoutContext | undefined>();
  const { game, loaded, fetchUpdatedGameData, achievementRevision, isUpdating } = useGameData(steamId, appid, language, layout?.showRewards);
  const [tableOrBox, setTableOrBox] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const milestones = steamId && searchParams.get('view') === 'milestones';
  const changeView = (showMilestones: boolean) => {
    const next = new URLSearchParams(searchParams);
    if (showMilestones) next.set('view', 'milestones');
    else next.delete('view');
    setSearchParams(next, { replace: true, state, preventScrollReset: true });
  };
  const status = searchParams.get('status');
  const achievementName = searchParams.get('achievement') || undefined;
  const unlockedFilter = status === 'locked' ? 0 : status === 'unlocked' ? 1 : -1;

  useEffect(() => {
    const boxView = localStorage.getItem('boxView') === 'true';
    if (!boxView) {
      setTableOrBox(false);
    }
  }, []);

  const handleToggleView = () => {
    setTableOrBox(!tableOrBox);
    localStorage.setItem('boxView', String(!tableOrBox));
  };

  const handleUnlockedFilterChange = (
    _: React.MouseEvent<HTMLElement>,
    value: string | null
  ) => {
    if (value === null) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    if (value === '0' || value === '1') {
      nextParams.set('status', value === '0' ? 'locked' : 'unlocked');
    } else {
      nextParams.delete('status');
    }
    setSearchParams(nextParams, { replace: true, state, preventScrollReset: true });
  };

  const handleBack = () => {
    if (layout?.canReturnToRewards) {
      navigate(-1);
      return;
    }
    if (backWindow === 'main') {
      navigate('/', { state });
      return;
    }

    if (backWindow === 'Stats' && !state?.fromStats) {
      navigate('/Stats/undefined', { replace: true });
      return;
    }
    if (globalThis.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate(backWindow === 'Stats' ? '/Stats/undefined' : '/Games');
  };

  return (
    <I18nextProvider i18n={i18n}>
      <Container maxWidth={false} disableGutters className="page-shell game-page">
        <Button className="game-page__back" startIcon={<ArrowBack />} onClick={handleBack}>
          {t(layout?.canReturnToRewards ? 'achievementRewardsBack' : backWindow === 'main' ? 'Profile'
            : backWindow === 'Stats' ? 'statsTitleGlobal' : 'Games')}
        </Button>
        {loaded && game && game.appid !== 0 ? (
          <>
            <GameHeader key={game.appid} game={game} />
            <GoalButton key={game.appid} appid={game.appid} />
            {steamId && (
              <div className="game-page__views" role="group" aria-label={t('gameMilestones')}>
                <Button aria-pressed={!milestones} onClick={() => changeView(false)}>{t('goalShowAllAchievements')}</Button>
                <Button aria-pressed={Boolean(milestones)} onClick={() => changeView(true)}>{t('gameMilestones')}</Button>
              </div>
            )}
            {milestones ? (
              <GameMilestones steamId={steamId} appid={game.appid} language={language} revision={achievementRevision + (layout?.dataRevision ?? 0)} />
            ) : (
              <>
                <ActionBar
                  gameAppid={game.appid}
                  onUpdate={fetchUpdatedGameData}
                  isUpdating={isUpdating}
                  onToggleView={handleToggleView}
                  unlockedFilter={unlockedFilter}
                  onUnlockedFilterChange={handleUnlockedFilterChange}
                />
                {achievementName && (
                  <Button onClick={() => {
                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.delete('achievement');
                    setSearchParams(nextParams, { replace: true, state, preventScrollReset: true });
                  }}>{t('goalShowAllAchievements')}</Button>
                )}
                <AchievementsDisplay
                  tableOrBox={tableOrBox}
                  minPercent={0}
                  maxPercent={100}
                  appid={game.appid}
                  achievementName={achievementName}
                  unlocked={unlockedFilter}
                  all={false}
                  revision={achievementRevision}
                />
              </>
            )}
          </>
        ) : (
          <p className="achievement-feedback" role="status">{t(loaded ? 'noAchievements' : 'loading')}</p>
        )}
      </Container>
    </I18nextProvider>
  );
};

export default GamePage;
