import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useRareAchievementCount } from '../hooks/useRareAchievementCount';
import { RARE_ACHIEVEMENT_CATEGORIES } from '../constants/achRareDiagram';
import { CustomPieChart } from '../components/CustomPieChart';
import { achievementStatsPath } from '../utils/statsRoutes';
import '../styles/scss/DashboardWidgets.scss';

interface AchRareDiagramProps {
  gameAppid?: number;
}

interface PieData {
  id: string;
  label: string;
  value: number;
  color: string;
}

export default function AchRareDiagram({
  gameAppid,
}: Readonly<AchRareDiagramProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { counts, isLoading, failed } = useRareAchievementCount(gameAppid);
  const dataToShow: PieData[] = RARE_ACHIEVEMENT_CATEGORIES.map((section) => ({
    id: section.apiKey,
    label: t(section.nameKey),
    value: counts?.[section.apiKey] ?? 0,
    color: section.color,
  })).filter((d) => d.value > 0);

  if (isLoading || failed || dataToShow.length === 0) {
    return <div className="chart-state" role={failed ? 'alert' : 'status'}>{t(failed ? 'LoadFail' : isLoading ? 'loading' : 'noAchievements')}</div>;
  }

  return (
    <>
      <div className="chart-center chart-center--pie">
        <CustomPieChart data={dataToShow} width={600} height={300}
          onSelect={range => navigate(achievementStatsPath(range, gameAppid), { state: { fromStats: true } })} />
      </div>
      <ul className="stats-chart-links">
        {dataToShow.map(({ id, label, value, color }) => (
          <li key={id}>
            <Link to={achievementStatsPath(id, gameAppid)} state={{ fromStats: true }}>
              <span className="stats-chart-links__swatch" style={{ backgroundColor: color }} aria-hidden="true" />
              {label} · {value}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
