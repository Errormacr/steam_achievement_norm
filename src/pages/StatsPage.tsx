import React, { useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { FaArrowLeft } from 'react-icons/fa';
import i18n from 'i18next';
import { Box, Card, CardContent, IconButton, Tab, Tabs, Typography } from '@mui/material';

import { useAchRareHistogramData } from '../hooks/useAchRareHistogramData';
import AchRareHistogram from '../features/AchRareHistogram';
import AchRareDiagram from '../features/AchRareDiagram';
import AchTimeHistogram from '../features/AchTimeHistogram';
import AchAccPercentHistogram from '../features/AchAccPercentHistogram';
import GamesByCompletionDiagram from '../features/GamesByCompletionDiagram';
import GamesPercentsByTimeChart from '../features/GamesPercentsByTimeChart';
import MonthlySummary from '../features/MonthlySummary';
import { useScrollRestore } from '../hooks/useScrollRestore';
import { currentStatsMonth, isStatsMonth } from '../utils/statsMonth';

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
  const [searchParams, setSearchParams] = useSearchParams();
  const { gameAppid } = useParams<{ gameAppid?: string }>();
  const { t } = useTranslation();
  const gameId = gameAppid ? Number(gameAppid) : undefined;
  const isGlobalStats = !gameAppid || Number.isNaN(gameId);
  const rawMonth = searchParams.get('month');
  const selectedMonth = isStatsMonth(rawMonth) && rawMonth <= currentStatsMonth() ? rawMonth : undefined;
  const showMonthly = isGlobalStats && Boolean(selectedMonth);
  const storageKey = `statsPage:${gameAppid ?? 'global'}${showMonthly ? ':monthly' : ''}`;

  useScrollRestore(storageKey, !showMonthly);

  const handleGoBack = () => {
    if (globalThis.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate('/');
  };

  const rarity = useAchRareHistogramData(isGlobalStats ? undefined : gameId, !showMonthly);
  const charts = useMemo(() => {
    const base = [
      {
        id: 'distribution',
        title: t('achievementsDistributionByPlayers'),
        content: <AchRareHistogram result={rarity} gameAppid={isGlobalStats ? undefined : gameId} />
      },
      {
        id: 'rarity',
        title: t('achievementsFrequencyByRarity'),
        content: <AchRareDiagram result={rarity} gameAppid={isGlobalStats ? undefined : gameId} />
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
  }, [gameId, isGlobalStats, rarity, t]);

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
        {isGlobalStats && (
          <Tabs
            aria-label={t('statsTitleGlobal')}
            value={showMonthly ? 'monthly' : 'overview'}
            onChange={(_, tab) => setSearchParams(tab === 'monthly' ? { month: currentStatsMonth() } : {}, { replace: true })}
            className="stats-page__tabs"
          >
            <Tab value="overview" label={t('monthlyOverview')} />
            <Tab value="monthly" label={t('monthlyTitle')} />
          </Tabs>
        )}
        {showMonthly && selectedMonth ? (
          <MonthlySummary month={selectedMonth} scrollKey={storageKey}
            onMonthChange={month => setSearchParams({ month }, { replace: true })} />
        ) : <div className="charts-container">
          {charts.map((chart) => (
            <ChartCard key={chart.id} title={chart.title}>
              {chart.content}
            </ChartCard>
          ))}
        </div>}
      </div>
    </I18nextProvider>
  );
};

export default StatsPage;
