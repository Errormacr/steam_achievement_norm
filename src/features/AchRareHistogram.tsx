import React from 'react';
import Histogram from '../components/Histogram';
import type { useAchRareHistogramData } from '../hooks/useAchRareHistogramData';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { achievementStatsPath } from '../utils/statsRoutes';

interface AchRareHistogramProps {
  gameAppid?: number;
  result: ReturnType<typeof useAchRareHistogramData>;
}

const AchRareHistogram: React.FC<AchRareHistogramProps> = ({ gameAppid, result }) => {
  const navigate = useNavigate();
  const { data, isLoading, error } = result;
  const { t } = useTranslation();

  if (isLoading) {
    return <div className="chart-state">{t('loading')}...</div>;
  }

  if (error) {
    return <div className="chart-state">{t('error')}: {error.message}</div>;
  }
  return (
    <>
      <Histogram
        onClick={({ activeLabel }) => navigate(achievementStatsPath(activeLabel, gameAppid), { state: { fromStats: true } })}
        data={data}
        xLabel={t('statsPlayerPercent')}
        yLabel={t('count')}
      />
      {data.some(item => item.count > 0) && (
        <details className="stats-range-links">
          <summary>{t('statsBrowseRarityRanges')}</summary>
          <ul className="stats-chart-links">
            {data.filter(item => item.count > 0).map(item => (
              <li key={item.name}>
                <Link to={achievementStatsPath(String(item.name), gameAppid)} state={{ fromStats: true }}>
                  {item.name} · {item.count}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
};

export default AchRareHistogram;
