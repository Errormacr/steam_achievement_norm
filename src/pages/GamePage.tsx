import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ArrowBack } from '@mui/icons-material';
import i18n from 'i18next';
import { Container, Button } from '@mui/material';
import GameHeader from '../components/GameHeader';
import ActionBar from '../components/ActionBar';
import { useGameData } from '../hooks/useGameData';
import AchievementsDisplay from '../features/AchievementsDisplay';
import '../styles/scss/PageShell.scss';
import '../styles/scss/GamePage.scss';

const GamePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { backWindow } = useParams<{ appid: string; backWindow: string }>();
  const { game, loaded, fetchUpdatedGameData } = useGameData();
  const [tableOrBox, setTableOrBox] = useState(true);
  const [unlockedFilter, setUnlockedFilter] = useState<-1 | 0 | 1>(-1);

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

    setUnlockedFilter(Number(value) as -1 | 0 | 1);
  };

  const handleBack = () => {
    if (backWindow === 'main') {
      navigate('/', { state });
      return;
    }

    if (globalThis.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate('/Games');
  };

  return (
    <I18nextProvider i18n={i18n}>
      <Container maxWidth={false} disableGutters className="page-shell game-page">
        <Button className="game-page__back" startIcon={<ArrowBack />} onClick={handleBack}>
          {backWindow === 'main' ? t('Profile') : t('Games')}
        </Button>
        {loaded && game.appid !== 0 ? (
          <>
            <GameHeader key={game.appid} game={game} />
            <ActionBar
              gameAppid={game.appid}
              onUpdate={fetchUpdatedGameData}
              onToggleView={handleToggleView}
              unlockedFilter={unlockedFilter}
              onUnlockedFilterChange={handleUnlockedFilterChange}
            />
            <AchievementsDisplay
              tableOrBox={tableOrBox}
              minPercent={0}
              maxPercent={100}
              appid={game.appid}
              unlocked={unlockedFilter}
              all={false}
            />
          </>
        ) : (
          <p className="achievement-feedback" role="status">{t(loaded ? 'noAchievements' : 'loading')}</p>
        )}
      </Container>
    </I18nextProvider>
  );
};

export default GamePage;
