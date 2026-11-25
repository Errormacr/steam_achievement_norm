import React from 'react';
import Histogram from '../components/Histogram';
import { UndatedAchievementsLink } from '../components/UndatedAchievementsLink';
import { useNavigate } from 'react-router-dom';
import { useTimeAchievementHistogramData } from '../hooks/useTimeAchievementHistogramData';
import { useTranslation } from 'react-i18next';

interface AchTimeHistogramProps {
  gameAppid?: number;
}

const AchTimeHistogram: React.FC<AchTimeHistogramProps> = ({ gameAppid }) => {
  const navigate = useNavigate();
  const { data, undatedCount } = useTimeAchievementHistogramData(gameAppid);
  const { t } = useTranslation();

  const handleClick = (el: { activeLabel: string }) => {
    const gameUrl = gameAppid ? `/${gameAppid}` : '/undefined';
    navigate(`/Achievements/0/100/${el.activeLabel}/Stats${gameUrl}`, { state: { fromStats: true } });
  };

  return (
    <>
      {data.length || !undatedCount
        ? <Histogram onClick={handleClick} data={data} yLabel={t('count')} />
        : <p className="chart-state">{t('statsNoKnownUnlockDates')}</p>}
      <UndatedAchievementsLink count={undatedCount} gameAppid={gameAppid} />
    </>
  );
};

export default AchTimeHistogram;
