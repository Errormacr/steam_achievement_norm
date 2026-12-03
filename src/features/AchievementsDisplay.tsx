import React, { useCallback, useLayoutEffect, useRef } from 'react';
import Table from '../components/Table';
import { useTranslation } from 'react-i18next';
import { useAchievementFilters } from '../hooks/useAchievementFilters';
import { useAchievements } from '../hooks/useAchievements';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { AchievementFilterBar } from './AchievementFilterBar';
import { AchievementList } from './AchievementList';
import { isStatsMonth } from '../utils/statsMonth';
import '../styles/scss/AchConteiner.scss';
import '../styles/scss/FilterSort.scss';

interface AchievementsDisplayProps {
    tableOrBox: boolean;
    minPercent?: number;
    maxPercent?: number;
    date?: string;
    day?: string;
    appid?: number;
    achievementName?: string;
    unlocked?: -1 | 0 | 1;
    all: boolean;
    renderSummary?: (count: number) => string;
    onRowsReady?: () => void;
    revision?: number;
}

const AchievementsDisplay: React.FC<AchievementsDisplayProps> = ({
  tableOrBox,
  minPercent,
  maxPercent,
  date,
  day,
  appid,
  achievementName,
  unlocked,
  all,
  renderSummary,
  onRowsReady,
  revision
}) => {
  const { t } = useTranslation();
  const { filters, setFilters } = useAchievementFilters();
  const timeZone = isStatsMonth(date) ? 'UTC' : undefined;
  const list = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ key: string | undefined; top: number }>();
  const captureAnchor = useCallback(() => {
    const visible = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-achievement-row]') ?? [])
      .find(element => {
        const rect = element.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
    if (visible) anchor.current = { key: visible.dataset.achievementRow, top: visible.getBoundingClientRect().top };
  }, []);
  const { ach, isLoading, hasMore, failed, newAchievements, setPage, routeCount, requestKey } = useAchievements(
    filters, { minPercent, maxPercent, date, day, appid, achievementName, unlocked, all }, tableOrBox ? 50 : 100, revision, captureAnchor, Boolean(renderSummary)
  );
  useLayoutEffect(() => {
    if (requestKey && !isLoading && !failed) onRowsReady?.();
  }, [requestKey, isLoading, failed, onRowsReady]);
  useLayoutEffect(() => {
    const previous = anchor.current;
    anchor.current = undefined;
    if (!previous) return;
    const element = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-achievement-row]') ?? [])
      .find(row => row.dataset.achievementRow === previous.key);
    if (element) window.scrollBy(0, element.getBoundingClientRect().top - previous.top);
  }, [ach]);
  const lastElementRef = useInfiniteScroll(() => setPage(page => page + 1), hasMore, isLoading);

  const handleSort = (value: string) => setFilters(previous => ({
    ...previous,
    selectedValue: value,
    desc: previous.selectedValue === value ? !previous.desc : true
  }));

  return (
    <div className="AchSet" ref={list}>
      <AchievementFilterBar
        all={all}
        filters={filters}
        onFilterChange={setFilters}
        minPercent={minPercent}
        maxPercent={maxPercent}
      />
      {renderSummary && routeCount !== undefined && <p className="achievement-summary">{renderSummary(routeCount)}</p>}
      {tableOrBox ? (
        <Table
          achievements={ach}
          all={all}
          selectedSort={filters.selectedValue}
          descending={filters.desc}
          onSort={handleSort}
          lastElementRef={lastElementRef}
          timeZone={timeZone}
        />
      ) : (
        <AchievementList
          achievements={ach}
          showGame={all}
          newAchievements={newAchievements}
          lastAchievementRef={lastElementRef}
          timeZone={timeZone}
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
