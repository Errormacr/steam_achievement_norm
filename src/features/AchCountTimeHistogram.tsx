import React from 'react';
import Histogram from '../components/Histogram';
import { UndatedAchievementsLink } from '../components/UndatedAchievementsLink';
import { useNavigate } from 'react-router-dom';
import { useTimeAchievementHistogramData } from '../hooks/useTimeAchievementHistogramData';
import { useTranslation } from 'react-i18next';

interface HistogramClickEvent {
  activeLabel: string;
}

interface AchCountTimeHistogramProps {
  gameAppid?: number;
}

const AchCountTimeHistogram: React.FC<AchCountTimeHistogramProps> = ({ gameAppid }) => {
  const navigate = useNavigate();
  const { data, undatedCount } = useTimeAchievementHistogramData(gameAppid);
  const { t } = useTranslation();
  let total = 0;
  const cumulative = data.map(point => {
    total += point.count;
    return { ...point, count: total };
  });

  const handleHistogramClick = (event: HistogramClickEvent) => {
    const gameUrl = gameAppid ? `/${gameAppid}` : '/undefined';
    navigate(
      `/Achievements/0/100/${event.activeLabel}/Stats${gameUrl}`, { state: { fromStats: true } }
    );
  };

  return (
    <>
      {cumulative.length || !undatedCount
        ? <Histogram onClick={handleHistogramClick} data={cumulative} yLabel={t('count')} />
        : <p className="chart-state">{t('statsNoKnownUnlockDates')}</p>}
      <UndatedAchievementsLink count={undatedCount} gameAppid={gameAppid} />
    </>
  );
};

export default AchCountTimeHistogram;
