import React from 'react';
import { useGamesByCompletion } from '../hooks/useGamesByCompletion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatCompletionBucket } from '../constants/gameFilters';
import '../styles/scss/DashboardWidgets.scss';

export default function GamesByCompletionDiagram() {
  const data = useGamesByCompletion();
  const { t, i18n } = useTranslation();

  const maxValue = Math.max(...data.map(d => d.count), 1);
  const formatCount = new Intl.NumberFormat(i18n.language === 'russian' ? 'ru' : 'en');

  if (!data.length) return <div className="chart-state" role="status">{t('noGames')}</div>;

  return (
    <div className="completion-chart">
      <ul className="completion-bars">
        {data.map((item) => (
          <li key={item.range}>
            <Link className="completion-bars__item" to={`/Games?completion=${item.range}`} state={{ fromStats: true }}>
              <span className="completion-bars__count">{formatCount.format(item.count)}</span>
              <div
                aria-hidden="true"
                className={`completion-bars__bar${item.range === '100' ? ' completion-bars__bar--complete' : ''}`}
                style={{ height: `${(item.count / maxValue) * 70}%` }}
              />
              <span className="completion-bars__range">{formatCompletionBucket(item.range)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
