import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { FaArrowLeft } from 'react-icons/fa';
import i18n from 'i18next';
import { Box, Card, CardContent, IconButton, Typography } from '@mui/material';

import AchRareHistogram from '../features/AchRareHistogram';
import AchRareDiagram from '../features/AchRareDiagram';
import AchTimeHistogram from '../features/AchTimeHistogram';
import AchAccPercentHistogram from '../features/AchAccPercentHistogram';
import GamesByCompletionDiagram from '../features/GamesByCompletionDiagram';
import GamesPercentsByTimeChart from '../features/GamesPercentsByTimeChart';
import { useScrollRestore } from '../hooks/useScrollRestore';

import '../styles/scss/StatsPage.scss';
import '../styles/scss/PageShell.scss';

const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Card className="chart-card">
    <CardContent>
      <Typography variant="h6" component="h2" gutterBottom className="chart-card__title">
        {title}
      </Typography>
      {children}
    </CardContent>
  </Card>
);

const StatsPage: React.FC = () => {
  const navigate = useNavigate();
  const { gameAppid } = useParams<{ gameAppid?: string }>();
  const { t } = useTranslation();
  const gameId = gameAppid ? Number(gameAppid) : undefined;
  const isGlobalStats = !gameAppid || Number.isNaN(gameId);
  const storageKey = useMemo(() => `statsPage:${gameAppid ?? 'global'}`, [gameAppid]);

  // Call hook for its side effect (scroll restore via useEffect)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _restore = useScrollRestore(storageKey);

  const handleGoBack = () => {
    if (globalThis.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate('/');
  };

  const charts = useMemo(() => {
    const base = [
      {
        id: 'distribution',
        title: t('achievementsDistributionByPlayers'),
        content: <AchRareHistogram gameAppid={isGlobalStats ? undefined : gameId} />
      },
      {
        id: 'rarity',
        title: t('achievementsFrequencyByRarity'),
        content: <AchRareDiagram gameAppid={isGlobalStats ? undefined : gameId} />
      },
      {
        id: 'received-per-day',
        title: t('achievementsReceivedPerDay'),
        content: <AchTimeHistogram gameAppid={isGlobalStats ? undefined : gameId} />
      }
    ];
    if (isGlobalStats) {
      base.push(
        {
          id: 'average-by-day',
          title: t('averageAccountAchievementsByDay'),
          content: <AchAccPercentHistogram />
        },
        {
          id: 'games-by-completion',
          title: t('gamesByCompletion'),
          content: <GamesByCompletionDiagram />
        },
        {
          id: 'games-percents-by-time',
          title: t('gamesPercentsByTime'),
          content: <GamesPercentsByTimeChart />
        }
      );
    }
    return base;
  }, [gameId, isGlobalStats, t]);

  return (
    <I18nextProvider i18n={i18n}>
      <div className={`stats-page page-shell${isGlobalStats ? ' stats-page--library' : ''}`}>
        <Box className="stats-page__header">
          <IconButton className="stats-page__back" onClick={handleGoBack} id="return" aria-label={t('Back')}>
            <FaArrowLeft />
          </IconButton>
          <div className="stats-header-text">
            <Typography variant="h4" component="h1" className="page-shell__title stats-page__title">
              {isGlobalStats ? t('statsTitleGlobal') : t('statsTitleGame')}
            </Typography>
            <Typography variant="subtitle2" className="stats-subtitle">
              {isGlobalStats ? t('statsSubtitleGlobal') : `${t('statsSubtitleGame')} ${gameId}`}
            </Typography>
          </div>
        </Box>
        <div className="charts-container">
          {charts.map((chart) => (
            <ChartCard key={chart.id} title={chart.title}>
              {chart.content}
            </ChartCard>
          ))}
        </div>
      </div>
    </I18nextProvider>
  );
};

export default StatsPage;
