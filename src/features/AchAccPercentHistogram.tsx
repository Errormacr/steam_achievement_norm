import React from 'react';
import Histogram from '../components/Histogram';
import { UndatedAchievementsLink } from '../components/UndatedAchievementsLink';
import { useAchAccPercentHistogramData } from '../hooks/useAchAccPercentHistogramData';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '../styles/scss/DashboardWidgets.scss';

const AchAccPercentHistogram : React.FC = () => {
  const navigate = useNavigate();
  const { data, undatedCount, currentPercent, isLoading, error } = useAchAccPercentHistogramData();
  const { t, i18n } = useTranslation();

  if (isLoading) {
    return <div className="chart-state">{t('loading')}...</div>;
  }

  if (error) {
    return <div className="chart-state">{t('error')}: {error.message}</div>;
  }
  return (
    <>
      {data.length || !undatedCount ? (
        <Histogram
          onClick={({ activeLabel }) => navigate(`/Achievements/0/100/${activeLabel}/Stats/undefined`, { state: { fromStats: true } })}
          data={data}
          yLabel={t('percent')}
          percent
        />
      ) : <p className="chart-state">{t('statsNoKnownUnlockDates')}</p>}
      {undatedCount > 0 && (
        <>
          <p>{t('statsCurrentAverageProgress', {
            percent: currentPercent.toLocaleString(i18n.language === 'russian' ? 'ru' : 'en', { maximumFractionDigits: 2 })
          })}</p>
          <UndatedAchievementsLink count={undatedCount} />
        </>
      )}
    </>
  );
};

export default AchAccPercentHistogram;
