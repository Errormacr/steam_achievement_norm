import React from 'react';
import Table from '../components/Table';
import { useTranslation } from 'react-i18next';
import { useAchievementFilters } from '../hooks/useAchievementFilters';
import { useAchievements } from '../hooks/useAchievements';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { AchievementFilterBar } from './AchievementFilterBar';
import { AchievementList } from './AchievementList';
import '../styles/scss/AchConteiner.scss';
import '../styles/scss/FilterSort.scss';

interface AchievementsDisplayProps {
    tableOrBox: boolean;
    minPercent?: number;
    maxPercent?: number;
    date?: string;
    appid?: number;
    achievementName?: string;
    unlocked?: -1 | 0 | 1;
    all: boolean;
    summary?: string;
    revision?: number;
}

const AchievementsDisplay: React.FC<AchievementsDisplayProps> = ({
  tableOrBox,
  minPercent,
  maxPercent,
  date,
  appid,
  achievementName,
  unlocked,
  all,
  summary,
  revision
}) => {
  const { t } = useTranslation();
  const { filters, setFilters } = useAchievementFilters();
  const { ach, isLoading, hasMore, failed, newAchievements, setPage } = useAchievements(
    filters, { minPercent, maxPercent, date, appid, achievementName, unlocked, all }, tableOrBox ? 50 : 100, revision
  );
  const lastElementRef = useInfiniteScroll(() => setPage(page => page + 1), hasMore, isLoading);

  const handleSort = (value: string) => setFilters(previous => ({
    ...previous,
    selectedValue: value,
    desc: previous.selectedValue === value ? !previous.desc : true
  }));

  return (
    <div className="AchSet">
      <AchievementFilterBar
        all={all}
        filters={filters}
        onFilterChange={setFilters}
        minPercent={minPercent}
        maxPercent={maxPercent}
      />
      {summary && <p className="achievement-summary">{summary}</p>}
      {tableOrBox ? (
        <Table
          achievements={ach}
          all={all}
          selectedSort={filters.selectedValue}
          descending={filters.desc}
          onSort={handleSort}
          lastElementRef={lastElementRef}
        />
      ) : (
        <AchievementList
          achievements={ach}
          showGame={all}
          newAchievements={newAchievements}
          lastAchievementRef={lastElementRef}
        />
      )}
      {failed && <p className="achievement-feedback" role="alert">{t('connectionError')}</p>}
      {isLoading && <p className="achievement-feedback" role="status">{t('loading')}</p>}
      {!isLoading && !failed && ach.length === 0 &&
        <p className="achievement-feedback" role="status">{t('noAchievements')}</p>}
    </div>
  );
};

export default AchievementsDisplay;
