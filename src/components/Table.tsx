import React from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/Table.scss';
import { AchievmentsFromView } from '../types';
import { AchievementRow } from './AchievementRow';

interface TableProps {
  achievements: AchievmentsFromView[];
  all: boolean;
  selectedSort: string | null;
  descending: boolean;
  timeZone?: string;
  onSort: (value: string) => void;
  lastElementRef: (node: HTMLTableRowElement | null) => void;
}

const Table: React.FC<TableProps> = ({ achievements, all, selectedSort, descending, onSort, lastElementRef, timeZone }) => {
  const { t } = useTranslation();
  const sortOptions = [
    { value: 'displayName', label: t('achievementTableTitle') },
    { value: 'percent', label: t('PercentAchSort') },
    { value: 'unlockedDate', label: t('achievementDateReceived') }
  ];

  return (
    <div className="table-container achievement-table">
      <table aria-label={t('Ach')}>
        <colgroup>
          <col />
          <col className="achievement-table__percent-column" />
          <col className="achievement-table__date-column" />
        </colgroup>
        <thead>
          <tr>
            {sortOptions.map(({ value, label }) => {
              const active = selectedSort === value;
              return (
                <th
                  key={value}
                  scope="col"
                  aria-sort={active ? (descending ? 'descending' : 'ascending') : undefined}
                >
                  <button type="button" onClick={() => onSort(value)}>
                    {label}
                    {active && <span aria-hidden="true">{descending ? ' ↓' : ' ↑'}</span>}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {achievements.map((achievement, index) => (
            <AchievementRow
              key={`${achievement.appid}-${achievement.name}`}
              achievement={achievement}
              showGame={all}
              isLast={index === achievements.length - 1}
              lastElementRef={lastElementRef}
              timeZone={timeZone}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
